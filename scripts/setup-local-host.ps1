# Oh My Stream - Windows Local Hostname Setup (oms.local -> 127.0.0.1)
# Run this script in PowerShell as Administrator.

$ErrorActionPreference = "Stop"

$TargetIP = "127.0.0.1"
$TargetHost = "oms.local"
$HostsPath = Join-Path $env:SystemRoot "System32\drivers\etc\hosts"

function Test-IsAdministrator {
    $currentIdentity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentIdentity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

Write-Host "[Oh My Stream] Checking hosts file: $HostsPath"

if (-not (Test-Path $HostsPath)) {
    Write-Error "[Oh My Stream] Hosts file not found at $HostsPath"
    exit 1
}

$lines = Get-Content -Path $HostsPath -Encoding UTF8
$matchedIp = $null

foreach ($rawLine in $lines) {
    $cleanLine = ($rawLine -split "#", 2)[0].Trim()
    if ([string]::IsNullOrWhiteSpace($cleanLine)) {
        continue
    }

    $parts = $cleanLine -split "\s+"
    if ($parts.Length -lt 2) {
        continue
    }

    $ip = $parts[0]
    $hosts = $parts[1..($parts.Length - 1)] | ForEach-Object { $_.ToLowerInvariant() }
    if ($hosts -contains $TargetHost.ToLowerInvariant()) {
        $matchedIp = $ip
        break
    }
}

if ($null -ne $matchedIp) {
    if ($matchedIp -eq $TargetIP) {
        Write-Host "[Oh My Stream] OK: '$TargetHost' is already mapped to $TargetIP. No changes made." -ForegroundColor Green
        exit 0
    } else {
        Write-Warning "[Oh My Stream] '$TargetHost' is currently mapped to '$matchedIp' instead of '$TargetIP'. Existing entry was not modified."
        exit 1
    }
}

if (-not (Test-IsAdministrator)) {
    Write-Host "[Oh My Stream] Administrator permission is required to modify $HostsPath." -ForegroundColor Red
    Write-Host "[Oh My Stream] Please right-click PowerShell, choose 'Run as Administrator', and run:" -ForegroundColor Yellow
    Write-Host "  powershell -ExecutionPolicy Bypass -File scripts\setup-local-host.ps1"
    exit 1
}

$rawContent = Get-Content -Path $HostsPath -Raw -Encoding UTF8
$needsNewline = ($rawContent.Length -gt 0) -and (-not $rawContent.EndsWith("`n")) -and (-not $rawContent.EndsWith("`r"))
$prefix = if ($needsNewline) { "`r`n" } else { "" }

Add-Content -Path $HostsPath -Value "$prefix$TargetIP $TargetHost" -Encoding UTF8
Write-Host "[Oh My Stream] Success: Added '$TargetIP $TargetHost' to $HostsPath." -ForegroundColor Green
Write-Host "[Oh My Stream] You can now access Oh My Stream at http://oms.local:5173"
