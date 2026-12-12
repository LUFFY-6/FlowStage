param(
  [Parameter(Mandatory=$true)][string]$DocxPath,
  [Parameter(Mandatory=$true)][string]$PdfPath
)
$ErrorActionPreference = "Stop"
Unblock-File -Path $DocxPath -ErrorAction SilentlyContinue
$outDir = Split-Path -Parent $PdfPath
if ($outDir -and !(Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$word.AutomationSecurity = 3
$doc = $null
try {
  $doc = $word.Documents.Open($DocxPath, $false, $true, $false)
  $doc.SaveAs([ref][object]$PdfPath, [ref][object]17)
  Write-Output "OK"
} finally {
  if ($doc -ne $null) {
    try { $doc.Close([ref][object]$false) } catch {}
  }
  try { $word.Quit([ref][object]$false) } catch {}
  try { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($word) | Out-Null } catch {}
}
