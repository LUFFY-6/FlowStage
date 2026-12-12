@echo off
chcp 65001 >nul
title FlowStage - Production Mode
cd /d "%~dp0"

echo ========================================================
echo   FlowStage 心流演练场 - 生产环境一键启动 (Production)
echo ========================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"

if not exist "node_modules" (
    echo [1/3] 正在自动安装依赖...
    call npm.cmd install --no-audit --no-fund
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ensure-production-build.ps1"
if errorlevel 1 (
    echo [启动失败] 生产包构建失败，请查看上面的日志。
    pause
    exit /b 1
)

echo [启动中] 生产级服务已启动，正在自动打开浏览器...
echo [访问地址] http://localhost:3000
echo.

start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "for($i=0;$i -lt 40;$i++){ Start-Sleep -Milliseconds 500; try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop; Start-Process 'http://localhost:3000'; break } catch {} }"

call npm.cmd run start
pause
