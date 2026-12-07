@echo off
setlocal
title Nu-Tab Hermes Dashboard setup
set "INSTALLER=%TEMP%\NuTab-Hermes-Installer-%RANDOM%.ps1"
echo.
echo  Nu-Tab / Hermes Dashboard launcher setup
echo  -----------------------------------------
echo.
echo  Downloading the one-time installer...
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Chimthuwu/Nu-Tab/6132fa9a7fe82146c235a4a19bec67d43bf26683/scripts/install-hermes-dashboard.ps1' -OutFile '%INSTALLER%'; if ((Get-FileHash -LiteralPath '%INSTALLER%' -Algorithm SHA256).Hash -ne '3d9703b6a373ae5611185cfadcb014a6628c81ce6acfdcd0b44ea9708cbc23db') { Remove-Item -LiteralPath '%INSTALLER%'; exit 1 }"
if errorlevel 1 (
  echo.
  echo  Could not download the installer. Check your internet connection.
  pause
  exit /b 1
)
if not exist "%INSTALLER%" (
  echo.
  echo  Installer file was not created.
  pause
  exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%INSTALLER%"
set "RESULT=%ERRORLEVEL%"
del "%INSTALLER%" >nul 2>&1
echo.
if not "%RESULT%"=="0" echo  Setup did not complete successfully.
pause
exit /b %RESULT%
