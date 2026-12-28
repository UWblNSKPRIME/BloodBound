$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
$dir = Join-Path $env:TEMP 'opencode\bloodbound-dashboard'
$bun = (Get-Command bun).Source
$env:DASH_PORT = '7317'
$mutex = [Threading.Mutex]::new($false, 'Local\BloodBoundDashboard7317')
try { $owned = $mutex.WaitOne(0) }
catch [Threading.AbandonedMutexException] { $owned = $true }
if (!$owned) { $mutex.Dispose(); return }

function Write-DashboardLog([string]$message) {
    Add-Content -LiteralPath "$dir\watchdog.log" -Encoding UTF8 -Value "$(Get-Date -Format o) $message"
}

try {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    while ($true) {
        $listeners = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
        if ($listeners | Where-Object { $_.Port -eq 7317 -and $_.Address.ToString() -in '127.0.0.1','0.0.0.0','::' }) {
            Write-DashboardLog 'Port 7317 already in use. Leaving listener untouched.'
            break
        }
        Set-Content "$dir\watchdog.pid" $PID
        $server = Start-Process -FilePath $bun -ArgumentList 'coord/dashboard/serve.mjs' -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput "$dir\server.log" -RedirectStandardError "$dir\server.err.log"
        # Windows PowerShell needs the handle cached before exit to read ExitCode.
        $null = $server.Handle
        Set-Content "$dir\server.pid" $server.Id
        Write-DashboardLog "watchdog=$PID server=$($server.Id) started"
        $server.WaitForExit()
        Write-DashboardLog "server=$($server.Id) exit=$($server.ExitCode)"
        $code = $server.ExitCode
        $server.Dispose()
        if ($code -eq 0) { break }
        Get-Content "$dir\server.err.log" -Tail 20 | ForEach-Object { Write-DashboardLog $_ }
        Start-Sleep -Seconds 2
    }
} catch {
    Write-DashboardLog $_.Exception.Message
    throw
} finally {
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
