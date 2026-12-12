$ErrorActionPreference = "Continue"
$root = (Get-Location).Path
$docxDir = Join-Path $root "public\resume-templates\docx"
$pdfDir = Join-Path $root "public\resume-templates\pdfs"
if (!(Test-Path $pdfDir)) { New-Item -ItemType Directory -Path $pdfDir -Force | Out-Null }

Get-ChildItem -Path $docxDir -Filter "*.docx" | Unblock-File -ErrorAction SilentlyContinue

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$word.AutomationSecurity = 3

$files = Get-ChildItem -Path $docxDir -Filter "*.docx" | Sort-Object Name
$ok = 0
$fail = 0

foreach ($f in $files) {
  $pdfPath = Join-Path $pdfDir ($f.BaseName + ".pdf")
  $doc = $null
  try {
    $doc = $word.Documents.Open($f.FullName, $false, $true, $false)
    $doc.SaveAs([ref][object]$pdfPath, [ref][object]17)
    $doc.Close([ref][object]$false)
    $ok++
    if ($ok % 10 -eq 0) { Write-Output "PROGRESS: $ok / $($files.Count)" }
  } catch {
    Write-Output "FAIL: $($f.Name) -> $($_.Exception.Message)"
    if ($doc -ne $null) { try { $doc.Close([ref][object]$false) } catch {} }
    $fail++
  }
}

try { $word.Quit([ref][object]$false) } catch {}
try { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($word) | Out-Null } catch {}
Write-Output "DONE_PDF: ok=$ok fail=$fail"
