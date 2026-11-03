@echo off
echo ===============================================================================
echo  Building MyStor Desktop Connector for Windows (x64)
echo ===============================================================================

cd /d "%~dp0"

echo 1. Checking Wails and Go installation...
where wails >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Wails CLI not found in PATH!
    echo Please install it via: go install github.com/wailsapp/wails/v2/cmd/wails@latest
    exit /b 1
)

echo 2. Building production Windows binary...
wails build -o MyStorConnector.exe -platform windows/amd64

if %errorlevel% neq 0 (
    echo [ERROR] Wails build failed!
    exit /b %errorlevel%
)

echo.
echo ===============================================================================
echo [SUCCESS] Windows Build Complete!
echo Binary created at: build\bin\MyStorConnector.exe
echo ===============================================================================
powershell -Command "Get-FileHash -Algorithm SHA256 'build\bin\MyStorConnector.exe'"
echo.
pause
