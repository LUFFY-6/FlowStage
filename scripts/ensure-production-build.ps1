$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

$buildId = '.next/BUILD_ID'
$buildStamp = '.next/flowstage-build-start.utc'
$inputs = @(
    'src', 'public', 'scripts', 'package.json', 'package-lock.json',
    'next.config.ts', 'tsconfig.json', 'postcss.config.mjs',
    '.env', '.env.local', '.env.production', '.env.production.local'
)
$latestInput = $inputs | Where-Object { Test-Path -LiteralPath $_ } |
    ForEach-Object { Get-ChildItem -LiteralPath $_ -File -Recurse -Force } |
    Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
$lastBuildStarted = [datetime]::MinValue
if (Test-Path -LiteralPath $buildStamp) {
    $ticks = 0L
    if ([long]::TryParse((Get-Content -LiteralPath $buildStamp -Raw).Trim(), [ref]$ticks) -and
        $ticks -ge 0 -and $ticks -le [datetime]::MaxValue.Ticks) {
        $lastBuildStarted = [datetime]::new($ticks, [DateTimeKind]::Utc)
    }
}
if ((Test-Path -LiteralPath $buildId) -and $lastBuildStarted -ge $latestInput.LastWriteTimeUtc) {
    Write-Host '[FlowStage] Reusing up-to-date production build.'
    exit 0
}

Write-Host '[FlowStage] Building the latest sources for production...'
$started = [datetime]::UtcNow
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
if (!(Test-Path -LiteralPath $buildId)) {
    throw 'Next.js completed without producing a BUILD_ID.'
}
Set-Content -LiteralPath $buildStamp -Value $started.Ticks -Encoding ASCII
