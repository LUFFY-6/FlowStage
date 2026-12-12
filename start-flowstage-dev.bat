@echo off
chcp 65001 >nul
title FlowStage - Development Mode
cd /d "%~dp0"

echo ========================================================
echo   FlowStage 心流演练场 - 开发模式启动 (Development)
echo ========================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"

if not exist "node_modules" (
    echo [1/2] 首次运行，正在自动安装依赖...
    call npm.cmd install --no-audit --no-fund
)

echo [启动中] 正在启动本地开发服务并自动打开浏览器...
echo [访问地址] http://localhost:3000
echo.

start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "for($i=0;$i -lt 45;$i++){ Start-Sleep -Milliseconds 500; try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop; Start-Process 'http://localhost:3000'; break } catch {} }"

call npm.cmd run dev
pause
