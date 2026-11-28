$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'load_env.ps1') -Root $root

Push-Location (Join-Path $root 'frontend')
try {
  if (-not (Test-Path 'node_modules')) { npm install }
  npm run lint
  npm run typecheck
  npm test
  npm run build
}
finally { Pop-Location }

$venvPython = Join-Path $root '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $venvPython)) { python -m venv (Join-Path $root '.venv') }

Push-Location (Join-Path $root 'backend')
try {
  if (-not $env:DJANGO_SECRET_KEY) { $env:DJANGO_SECRET_KEY = 'local-verification-only-not-a-production-secret' }
  & $venvPython -m pip install -r requirements.txt
  & $venvPython manage.py check
  & $venvPython -m pytest
}
finally { Pop-Location }