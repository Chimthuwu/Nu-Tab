#requires -Version 5.1
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Write-Host ''
Write-Host 'Nu-Tab / Hermes Dashboard launcher setup' -ForegroundColor Cyan

$hermesCommand = Get-Command hermes -All -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandType -in @('Application', 'ExternalScript') } |
    Select-Object -First 1
if (-not $hermesCommand) {
    Write-Host 'Hermes CLI was not found in this PowerShell PATH.' -ForegroundColor Red
    Write-Host 'Open a PowerShell window where the Hermes command works, then run setup again.'
    Read-Host 'Press Enter to close'
    exit 1
}
$hermesPath = if ($hermesCommand.Path) { $hermesCommand.Path } else { $hermesCommand.Source }
if (-not $hermesPath -or -not (Test-Path -LiteralPath $hermesPath)) { throw "Could not resolve Hermes executable: $hermesPath" }

$installDir = Join-Path $env:LOCALAPPDATA 'NuTab\HermesDashboard'
New-Item -ItemType Directory -Path $installDir -Force | Out-Null
$launcherPath = Join-Path $installDir 'Start-HermesDashboard.ps1'
Set-Content -LiteralPath (Join-Path $installDir 'HermesCommandPath.txt') -Value $hermesPath -Encoding UTF8
Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Chimthuwu/Nu-Tab/main/scripts/start-hermes-dashboard.ps1' -OutFile $launcherPath

$protocolRoot = 'HKCU:\Software\Classes\nutab-hermes'
$commandKey = Join-Path $protocolRoot 'shell\open\command'
New-Item -Path $commandKey -Force | Out-Null
Set-Item -Path $protocolRoot -Value 'URL:Nu-Tab Hermes Dashboard' -Force
New-ItemProperty -Path $protocolRoot -Name 'URL Protocol' -PropertyType String -Value '' -Force | Out-Null
$powerShellExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$protocolCommand = '"' + $powerShellExe + '" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $launcherPath + '" "%1"'
Set-Item -Path $commandKey -Value $protocolCommand -Force

Write-Host 'Installed the per-user Nu-Tab Hermes launcher.' -ForegroundColor Green
Write-Host 'The dashboard remains local to this PC at 127.0.0.1:9119.'
& $launcherPath
