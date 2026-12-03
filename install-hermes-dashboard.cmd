@echo off
setlocal
 title Nu-Tab Hermes Dashboard setup
set "INSTALLER=%TEMP%\NuTab-Hermes-Installer-%RANDOM%.ps1"
echo.
echo  Nu-Tab / Hermes Dashboard launcher setup
echo  -----------------------------------------
echo.
echo  Downloading the one-time installer...
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Chimthuwu/Nu-Tab/main/scripts/install-hermes-dashboard.ps1' -OutFile '%INSTALLER%'"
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
