param([string]$LaunchUri, [switch]$Serve)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSCommandPath
$hermesPathFile = Join-Path $root 'HermesCommandPath.txt'
$logPath = Join-Path $root 'dashboard.log'
$stdoutPath = Join-Path $root 'dashboard.stdout.log'
$stderrPath = Join-Path $root 'dashboard.stderr.log'
$dashboardUrl = 'http://127.0.0.1:9119/'
$statusUrl = 'http://127.0.0.1:9119/api/status'
$hermesPath = (Get-Content -LiteralPath $hermesPathFile -Raw).Trim()

function Test-HermesDashboard {
    try {
        $response = Invoke-WebRequest -Uri $statusUrl -UseBasicParsing -TimeoutSec 2
        return ($response.StatusCode -eq 200)
    } catch {
        return $false
    }
}

if ($Serve) {
    "[$(Get-Date -Format o)] Starting Hermes dashboard at 127.0.0.1:9119" |
        Out-File -LiteralPath $logPath -Append -Encoding UTF8

    # Hermes may write its normal ready banner to stderr. Launch it as a child
    # process so PowerShell cannot promote that text to a terminating error.
    try {
        Remove-Item -LiteralPath $stdoutPath, $stderrPath -Force -ErrorAction SilentlyContinue
        $process = Start-Process -FilePath $hermesPath -ArgumentList @(
            'dashboard', '--no-open', '--host', '127.0.0.1', '--port', '9119'
        ) -WorkingDirectory $env:USERPROFILE -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -NoNewWindow -Wait -PassThru

        "[$(Get-Date -Format o)] Hermes dashboard process exited with code $($process.ExitCode)." |
            Out-File -LiteralPath $logPath -Append -Encoding UTF8
        if (Test-Path -LiteralPath $stdoutPath) {
            Get-Content -LiteralPath $stdoutPath | Out-File -LiteralPath $logPath -Append -Encoding UTF8
        }
        if (Test-Path -LiteralPath $stderrPath) {
            Get-Content -LiteralPath $stderrPath | Out-File -LiteralPath $logPath -Append -Encoding UTF8
        }
        exit $process.ExitCode
    } catch {
        $_ | Out-String | Out-File -LiteralPath $logPath -Append -Encoding UTF8
        exit 1
    }
}

if (-not (Test-HermesDashboard)) {
    $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $PSCommandPath + '" -Serve'
    Start-Process -FilePath $powershell -ArgumentList $arguments -WindowStyle Hidden | Out-Null

    $deadline = (Get-Date).AddSeconds(30)
    do {
        Start-Sleep -Milliseconds 500
    } while ((Get-Date) -lt $deadline -and -not (Test-HermesDashboard))
}

if (Test-HermesDashboard) {
    Start-Process $dashboardUrl
} else {
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show(
        "Hermes did not start successfully.`n`nCheck the log at:`n$logPath`n`nConfirm that the Hermes CLI works in PowerShell, then run the Nu-Tab launcher setup again.",
        'Nu-Tab / Hermes Dashboard',
        [System.Windows.MessageBoxButton]::OK,
        [System.Windows.MessageBoxImage]::Warning
    ) | Out-Null
}
