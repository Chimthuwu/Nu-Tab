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
Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Chimthuwu/Nu-Tab/98c362403b2fbc92a1bf47af3ba9faaa074f5fe1/scripts/start-hermes-dashboard.ps1' -OutFile $launcherPath
if ((Get-FileHash -LiteralPath $launcherPath -Algorithm SHA256).Hash -ne 'd78d6ff6b842c9555862e1a6fd82164e24b93673e447338c9bac765b8e83dbd8') {
    Remove-Item -LiteralPath $launcherPath -Force
    throw 'Launcher checksum mismatch. Setup stopped.'
}

# Use Windows Script Host as the protocol bridge so the browser does not
# display a PowerShell console when it invokes nutab-hermes://.
$vbsPath = Join-Path $installDir 'Launch-Hermes-Hidden.vbs'
$vbsLines = @(
    'Option Explicit',
    'Dim shell, fso, root, powershell, launcher, command',
    'Set shell = CreateObject("WScript.Shell")',
    'Set fso = CreateObject("Scripting.FileSystemObject")',
    'root = fso.GetParentFolderName(WScript.ScriptFullName)',
    'powershell = shell.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\WindowsPowerShell\v1.0\powershell.exe"',
    'launcher = root & "\Start-HermesDashboard.ps1"',
    'command = Chr(34) & powershell & Chr(34) & " -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File " & Chr(34) & launcher & Chr(34)',
    'shell.Run command, 0, False'
)
Set-Content -LiteralPath $vbsPath -Value ($vbsLines -join "`r`n") -Encoding ASCII

$protocolRoot = 'HKCU:\Software\Classes\nutab-hermes'
$commandKey = Join-Path $protocolRoot 'shell\open\command'
New-Item -Path $commandKey -Force | Out-Null
Set-Item -Path $protocolRoot -Value 'URL:Nu-Tab Hermes Dashboard' -Force
New-ItemProperty -Path $protocolRoot -Name 'URL Protocol' -PropertyType String -Value '' -Force | Out-Null
$wscriptExe = Join-Path $env:SystemRoot 'System32\wscript.exe'
$protocolCommand = '"' + $wscriptExe + '" "' + $vbsPath + '" "%1"'
Set-Item -Path $commandKey -Value $protocolCommand -Force

Write-Host 'Installed the per-user Nu-Tab Hermes launcher.' -ForegroundColor Green
Write-Host 'The URL handler now runs through a hidden Windows Script Host bridge.'
Write-Host 'The dashboard remains local to this PC at 127.0.0.1:9119.'
Start-Process -FilePath $wscriptExe -ArgumentList ('"' + $vbsPath + '"')
