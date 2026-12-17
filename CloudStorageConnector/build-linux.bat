@echo off
echo ===============================================================================
echo  Building MyStor Desktop Connector for Linux (x86_64 / amd64) via Docker
echo ===============================================================================

cd /d "%~dp0"

for /f "delims=" %%V in ('powershell -NoProfile -Command "(Get-Content 'wails.json' -Raw | ConvertFrom-Json).info.productVersion"') do if "%APP_VERSION%"=="" set "APP_VERSION=%%V"
for /f "delims=" %%N in ('powershell -NoProfile -Command "(Get-Content 'wails.json' -Raw | ConvertFrom-Json).outputfilename"') do set "OUT_NAME=%%N"
if "%APP_VERSION%"=="" set "APP_VERSION=1.0.0"
if "%OUT_NAME%"=="" set "OUT_NAME=MyStorConnector"

echo 1. Checking Docker...
docker info >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running!
    echo Please start Docker Desktop and try again.
    exit /b 1
)

echo 2. Building Docker Linux build image (cached after first build)...
docker build -f Dockerfile.build-linux -t mystor-connector-linux-builder .
if %errorlevel% neq 0 (
    echo [ERROR] Failed to build Linux builder Docker image!
    exit /b %errorlevel%
)

echo 3. Compiling native Linux binary (%OUT_NAME% v%APP_VERSION%)...
docker run --rm -e APP_VERSION=%APP_VERSION% -e APP_BIN_NAME=%OUT_NAME% -v "%cd%:/app" -v /app/frontend/node_modules mystor-connector-linux-builder
if %errorlevel% neq 0 (
    echo [ERROR] Linux build inside Docker failed!
    exit /b %errorlevel%
)

echo.
echo ===============================================================================
echo [SUCCESS] Linux Build Complete!
echo Binary created at: build\bin\%OUT_NAME%-linux-amd64
echo Installers created in: build\packages
echo ===============================================================================
if exist "build\bin\%OUT_NAME%-linux-amd64" (
    powershell -Command "Get-FileHash -Algorithm SHA256 'build\bin\%OUT_NAME%-linux-amd64'"
)
echo.
pause

