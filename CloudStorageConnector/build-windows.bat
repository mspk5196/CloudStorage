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

echo 2. Building production Windows installer and binary...
where makensis >nul 2>nul
if %errorlevel% equ 0 (
    wails build -clean -nsis -o MyStorConnector.exe -platform windows/amd64
) else (
    echo [WARN] NSIS ^(makensis^) not found in PATH — building standalone GUI binary without installer.
    echo        Install NSIS ^(https://nsis.sourceforge.io/^) to generate MyStorConnector-amd64-installer.exe
    wails build -clean -o MyStorConnector.exe -platform windows/amd64
)

if %errorlevel% neq 0 (
    echo [ERROR] Wails build failed!
    exit /b %errorlevel%
)

echo.
echo ===============================================================================
echo [SUCCESS] Windows Build Complete!
if exist "build\bin\MyStorConnector-amd64-installer.exe" (
    echo Installer created at: build\bin\MyStorConnector-amd64-installer.exe
    powershell -Command "Get-FileHash -Algorithm SHA256 'build\bin\MyStorConnector-amd64-installer.exe'"
)
echo Binary created at: build\bin\MyStorConnector.exe
echo ===============================================================================
powershell -Command "Get-FileHash -Algorithm SHA256 'build\bin\MyStorConnector.exe'"
echo.
pause
