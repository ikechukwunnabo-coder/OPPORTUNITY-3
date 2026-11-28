param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('frontend', 'backend')]
  [string]$Service
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'load_env.ps1') -Root $root

$venvPython = Join-Path $root '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $venvPython)) { python -m venv (Join-Path $root '.venv') }

if ($Service -eq 'frontend') {
  Push-Location (Join-Path $root 'frontend')
  try {
    if (-not (Test-Path 'node_modules')) { npm install }
    npm run dev
  }
  finally { Pop-Location }
}
else {
  Push-Location (Join-Path $root 'backend')
  try {
    & $venvPython -m pip install -r requirements.txt
    & $venvPython manage.py migrate --noinput
    $port = if ($env:DJANGO_DEV_PORT) { $env:DJANGO_DEV_PORT } else { '8001' }
    & $venvPython manage.py runserver "127.0.0.1:$port"
  }
  finally { Pop-Location }
}
