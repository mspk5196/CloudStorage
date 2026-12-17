@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

for /f "delims=" %%V in ('powershell -NoProfile -Command "(Get-Content 'wails.json' -Raw | ConvertFrom-Json).info.productVersion"') do set "VERSION=%%V"
for /f "delims=" %%N in ('powershell -NoProfile -Command "(Get-Content 'wails.json' -Raw | ConvertFrom-Json).outputfilename"') do set "OUT_NAME=%%N"
if "%VERSION%"=="" set "VERSION=1.0.0"
if "%OUT_NAME%"=="" set "OUT_NAME=MyStorConnector"

set "STAGE_DIR=build\msix-stage"
set "OUT_DIR=build\packages"
set "OUT_MSIX=%OUT_DIR%\%OUT_NAME%-%VERSION%-x64.msix"
set "EXE_PATH=build\bin\%OUT_NAME%.exe"
set "MANIFEST_PATH=build\windows\msix\AppxManifest.xml"
set "ICON_PNG=build\appicon.png"

if /i not "%~1"=="--skip-build" (
    echo [1/4] Building MyStorConnector.exe with Wails...
    where wails >nul 2>&1
    if errorlevel 1 (
        echo ERROR: 'wails' CLI not found in PATH. Run with --skip-build to package existing %EXE_PATH%.
        exit /b 1
    )
    call wails build -clean
    if errorlevel 1 (
        echo ERROR: Wails build failed.
        exit /b 1
    )
) else (
    echo [1/4] Skipping Wails build.
)

if not exist "%EXE_PATH%" (
    echo ERROR: %EXE_PATH% not found.
    exit /b 1
)
if not exist "%MANIFEST_PATH%" (
    echo ERROR: %MANIFEST_PATH% not found.
    exit /b 1
)
if not exist "%ICON_PNG%" (
    echo ERROR: %ICON_PNG% not found.
    exit /b 1
)

echo [2/4] Staging MSIX files and generating Store PNG assets...
if exist "%STAGE_DIR%" rmdir /s /q "%STAGE_DIR%"
mkdir "%STAGE_DIR%\Assets"
if not exist "%OUT_DIR%" mkdir "%OUT_DIR%"

copy /y "%EXE_PATH%" "%STAGE_DIR%\%OUT_NAME%.exe" >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$xml = [xml](Get-Content '%MANIFEST_PATH%' -Raw); $xml.Package.Identity.Version = '%VERSION%.0'; $xml.Package.Applications.Application.Executable = '%OUT_NAME%.exe'; $xml.Save((Join-Path (Resolve-Path '%STAGE_DIR%') 'AppxManifest.xml'))"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Add-Type -AssemblyName System.Drawing; " ^
  "$src = [System.Drawing.Image]::FromFile((Resolve-Path '%ICON_PNG%')); " ^
  "foreach ($item in @(@{Name='StoreLogo.png';Size=50}, @{Name='Square44x44Logo.png';Size=44}, @{Name='Square150x150Logo.png';Size=150})) { " ^
  "  $bmp = New-Object System.Drawing.Bitmap($item.Size, $item.Size); " ^
  "  $g = [System.Drawing.Graphics]::FromImage($bmp); " ^
  "  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic; " ^
  "  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality; " ^
  "  $g.DrawImage($src, 0, 0, $item.Size, $item.Size); " ^
  "  $bmp.Save((Join-Path (Resolve-Path '%STAGE_DIR%\Assets') $item.Name), [System.Drawing.Imaging.ImageFormat]::Png); " ^
  "  $g.Dispose(); $bmp.Dispose(); " ^
  "} " ^
  "$src.Dispose()"

if errorlevel 1 (
    echo ERROR: Failed to generate Store PNG assets.
    exit /b 1
)

echo [3/4] Locating makeappx.exe...
set "MAKEAPPX="
for /f "delims=" %%F in ('powershell -NoProfile -Command "Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin' -Filter 'makeappx.exe' -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.FullName -match '\\x64\\' } | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName"') do (
    set "MAKEAPPX=%%F"
)

if "%MAKEAPPX%"=="" (
    echo ERROR: makeappx.exe not found under Windows Kits 10. Install the Windows 10/11 SDK.
    exit /b 1
)

echo [4/4] Packing %OUT_MSIX%...
"%MAKEAPPX%" pack /d "%STAGE_DIR%" /p "%OUT_MSIX%" /o
if errorlevel 1 (
    echo ERROR: makeappx pack failed.
    exit /b 1
)

rmdir /s /q "%STAGE_DIR%"

echo.
echo SUCCESS: Created %OUT_MSIX%
echo Next: Update Identity Name/Publisher in %MANIFEST_PATH% to match Partner Center,
echo       re-run build-msix.bat, and upload %OUT_MSIX% to Microsoft Partner Center.
exit /b 0
