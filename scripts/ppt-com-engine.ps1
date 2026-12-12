param(
  [Parameter(Mandatory=$true)][ValidateSet("inspect","apply")][string]$Mode,
  [Parameter(Mandatory=$true)][string]$SourcePath,
  [string]$EditsJsonPath = "",
  [string]$OutPptxPath = "",
  [string]$OutPdfPath = "",
  [string]$OutJsonPath = ""
)

$ErrorActionPreference = "Stop"
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)

function Collect-TextShapes {
  param($shapes, [ref]$list, [string]$prefix = "")
  $count = $shapes.Count
  for ($i = 1; $i -le $count; $i++) {
    $sh = $shapes.Item($i)
    $key = if ($prefix) { "$prefix.$i" } else { "$i" }
    try {
      if ($sh.Type -eq 6) {
        Collect-TextShapes -shapes $sh.GroupItems -list $list -prefix $key
      } elseif ($sh.HasTextFrame -eq -1) {
        if ($sh.TextFrame.HasText -eq -1) {
          $txt = [string]$sh.TextFrame.TextRange.Text
          $clean = $txt.Replace("`r", "`n").Trim()
          if ($clean.Length -ge 1) {
            $fontSize = 0
            try { $fontSize = [math]::Round([double]$sh.TextFrame.TextRange.Font.Size, 1) } catch {}
            $list.Value += [PSCustomObject]@{
              shapePath = $key
              shapeName = [string]$sh.Name
              text      = $clean
              fontSize  = $fontSize
              maxChars  = [math]::Max(12, [math]::Ceiling($clean.Length * 1.25))
            }
          }
        }
      }
    } catch {}
  }
}

function Find-ShapeByName {
  param($shapes, [string]$targetName)
  if (-not $targetName) { return $null }
  for ($i = 1; $i -le $shapes.Count; $i++) {
    $sh = $shapes.Item($i)
    try {
      if ($sh.Type -eq 6) {
        $found = Find-ShapeByName -shapes $sh.GroupItems -targetName $targetName
        if ($null -ne $found) { return $found }
      } elseif ([string]$sh.Name -eq $targetName) {
        return $sh
      }
    } catch {}
  }
  return $null
}

function Set-ShapeTextSafely {
  param($slide, [string]$shapePath, [string]$shapeName, [string]$newText)
  $targetShape = $null
  if ($shapePath) {
    $parts = $shapePath.Split(".")
    $currentShapes = $slide.Shapes
    $okPath = $true
    for ($p = 0; $p -lt $parts.Length; $p++) {
      $idx = 0
      if (-not [int]::TryParse($parts[$p], [ref]$idx)) { $okPath = $false; break }
      if ($idx -lt 1 -or $idx -gt $currentShapes.Count) { $okPath = $false; break }
      $sh = $currentShapes.Item($idx)
      if ($p -lt ($parts.Length - 1)) {
        if ($sh.Type -ne 6) { $okPath = $false; break }
        $currentShapes = $sh.GroupItems
      } else {
        $targetShape = $sh
      }
    }
    if (-not $okPath) { $targetShape = $null }
  }

  # Fallback: match by exact shapeName if path shifted
  if (($null -eq $targetShape -or $targetShape.HasTextFrame -ne -1) -and $shapeName) {
    $targetShape = Find-ShapeByName -shapes $slide.Shapes -targetName $shapeName
  }

  if ($null -ne $targetShape -and $targetShape.HasTextFrame -eq -1) {
    $origLen = 0
    $origFontSize = 0.0
    try {
      $origLen = ([string]$targetShape.TextFrame.TextRange.Text).Trim().Length
      $origFontSize = [double]$targetShape.TextFrame.TextRange.Font.Size
    } catch {}

    $normalized = $newText.Replace("`r`n", "`r").Replace("`n", "`r")
    $targetShape.TextFrame.TextRange.Text = $normalized

    # Anti-overflow protection: enable word wrap and gentle shrink-to-fit if text grew
    try {
      $targetShape.TextFrame.WordWrap = -1
      if ($normalized.Trim().Length -gt 0 -and $origLen -gt 0 -and $normalized.Trim().Length -gt ($origLen * 1.15)) {
        # msoAutoSizeTextToFitShape = 2
        $targetShape.TextFrame2.AutoSize = 2
        if ($origFontSize -ge 14 -and $normalized.Trim().Length -gt ($origLen * 1.45)) {
          $scaled = [math]::Max(11, [math]::Floor($origFontSize * 0.86))
          $targetShape.TextFrame.TextRange.Font.Size = $scaled
        }
      }
    } catch {}
    return $true
  }
  return $false
}

function Set-SlideSpeakerNotes {
  param($slide, [string]$noteText)
  if (-not $noteText) { return }
  try {
    $notesShapes = $slide.NotesPage.Shapes
    for ($i = 1; $i -le $notesShapes.Count; $i++) {
      $ns = $notesShapes.Item($i)
      if ($ns.HasTextFrame -eq -1) {
        try {
          # Placeholder type 2 = ppPlaceholderBody (the notes body box)
          if ($ns.PlaceholderFormat.Type -eq 2) {
            $ns.TextFrame.TextRange.Text = $noteText.Replace("`r`n", "`r").Replace("`n", "`r")
            return
          }
        } catch {}
      }
    }
  } catch {}
}

$ppt = $null
$pres = $null
try {
  try { Unblock-File -Path $SourcePath -ErrorAction SilentlyContinue } catch {}
  $ppt = New-Object -ComObject PowerPoint.Application
  $ppt.DisplayAlerts = 1

  $pres = $ppt.Presentations.Open($SourcePath, -1, 0, 0)
  $slideCount = $pres.Slides.Count

  if ($Mode -eq "inspect") {
    $slidesOut = @()
    $limit = [math]::Min($slideCount, 35)
    for ($s = 1; $s -le $limit; $s++) {
      $slide = $pres.Slides.Item($s)
      $shapesList = @()
      Collect-TextShapes -shapes $slide.Shapes -list ([ref]$shapesList)
      $slidesOut += [PSCustomObject]@{
        slideIndex = $s
        shapes     = $shapesList
      }
    }
    $result = [PSCustomObject]@{
      totalSlides = $slideCount
      slides      = $slidesOut
    }
    $json = $result | ConvertTo-Json -Depth 6 -Compress
    if ($OutJsonPath) {
      [System.IO.File]::WriteAllText($OutJsonPath, $json, $utf8NoBom)
    } else {
      [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
      Write-Output $json
    }
  } elseif ($Mode -eq "apply") {
    $payloadRaw = [System.IO.File]::ReadAllText($EditsJsonPath, $utf8NoBom)
    $payload = $payloadRaw | ConvertFrom-Json

    # Support both legacy array-of-edits and upgraded { edits, keepSlides, speakerNotes } object
    $edits = @()
    $keepSlides = @()
    $speakerNotes = $null

    if ($payload -is [System.Array]) {
      $edits = $payload
    } else {
      if ($payload.edits) { $edits = $payload.edits }
      if ($payload.keepSlides) { $keepSlides = $payload.keepSlides }
      if ($payload.speakerNotes) { $speakerNotes = $payload.speakerNotes }
    }

    $applied = 0
    foreach ($ed in $edits) {
      $sIdx = [int]$ed.slideIndex
      if ($sIdx -ge 1 -and $sIdx -le $slideCount) {
        $slide = $pres.Slides.Item($sIdx)
        $sName = if ($ed.PSObject.Properties['shapeName']) { [string]$ed.shapeName } else { "" }
        $ok = Set-ShapeTextSafely -slide $slide -shapePath ([string]$ed.shapePath) -shapeName $sName -newText ([string]$ed.newText)
        if ($ok) { $applied++ }
      }
    }

    # Write per-slide Speaker Notes BEFORE deleting unselected slides (so indices match original!)
    if ($null -ne $speakerNotes) {
      foreach ($prop in $speakerNotes.PSObject.Properties) {
        $sIdx = 0
        if ([int]::TryParse($prop.Name, [ref]$sIdx)) {
          if ($sIdx -ge 1 -and $sIdx -le $slideCount) {
            Set-SlideSpeakerNotes -slide $pres.Slides.Item($sIdx) -noteText ([string]$prop.Value)
          }
        }
      }
    }

    # Trim unselected filler/sample slides cleanly from back to front!
    $trimmedCount = 0
    if ($keepSlides -and $keepSlides.Count -gt 0) {
      $keepSet = @{}
      foreach ($k in $keepSlides) { $keepSet[[int]$k] = $true }
      if ($keepSet.Count -ge 1 -and $keepSet.Count -lt $slideCount) {
        for ($s = $slideCount; $s -ge 1; $s--) {
          if (-not $keepSet.ContainsKey($s)) {
            try {
              $pres.Slides.Item($s).Delete()
              $trimmedCount++
            } catch {}
          }
        }
      }
    }

    $finalSlideCount = $pres.Slides.Count
    $outDir = Split-Path -Parent $OutPptxPath
    if ($outDir -and (-not (Test-Path $outDir))) {
      New-Item -ItemType Directory -Force -Path $outDir | Out-Null
    }
    $pres.SaveAs($OutPptxPath, 24)
    if ($OutPdfPath) {
      $pres.SaveAs($OutPdfPath, 32)
    }
    $resObj = [PSCustomObject]@{
      ok           = $true
      applied      = $applied
      trimmed      = $trimmedCount
      slides       = $finalSlideCount
    }
    $resJson = $resObj | ConvertTo-Json -Compress
    if ($OutJsonPath) {
      [System.IO.File]::WriteAllText($OutJsonPath, $resJson, $utf8NoBom)
    } else {
      Write-Output $resJson
    }
  }
} finally {
  if ($null -ne $pres) {
    try { $pres.Close() } catch {}
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($pres) | Out-Null
  }
  if ($null -ne $ppt) {
    try { $ppt.Quit() } catch {}
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
  }
  [GC]::Collect()
}
