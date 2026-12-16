# Runs the Zento sync server natively on Windows (no Docker) on 0.0.0.0:$BACKEND_PORT.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$SyncDir = Join-Path $Root 'sync-server'
$EnvFile = Join-Path $Root '.env'

if (Test-Path $EnvFile) {
  Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith('#') -and $line -match '^([^=]+)=(.*)$') {
      $name = $Matches[1].Trim()
      $val = $Matches[2].Trim()
      if (-not (Test-Path "Env:$name")) {
        Set-Item -Path "Env:$name" -Value $val
      }
    }
  }
}

$Port = if ($env:BACKEND_PORT) { $env:BACKEND_PORT } elseif ($env:PORT) { $env:PORT } else { '8765' }

Set-Location $SyncDir
$VenvPython = Join-Path $SyncDir '.venv\Scripts\python.exe'
if (-not (Test-Path $VenvPython)) {
  python -m venv .venv
}

& $VenvPython -m pip install -q -r requirements.txt

Write-Host 'Zento sync server - use one of these URLs in the app Sync tab:'
Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
  ForEach-Object { Write-Host "  http://$($_.IPAddress):$Port   ($($_.InterfaceAlias))" }
Write-Host "  http://localhost:$Port   (this machine only)"
Write-Host ''

& $VenvPython -m uvicorn app.main:app --host 0.0.0.0 --port $Port
