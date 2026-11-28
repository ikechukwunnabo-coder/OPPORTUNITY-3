param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$envFile = Join-Path $Root '.env'
if (-not (Test-Path -LiteralPath $envFile)) { return }

foreach ($line in Get-Content -LiteralPath $envFile) {
  if ($line -match '^\s*([^#=\s][^=]*)=(.*)$') {
    $key = $Matches[1].Trim()
    $value = $Matches[2].Trim()
    $quoted = $value.Length -ge 2 -and (
      ($value.StartsWith('"') -and $value.EndsWith('"')) -or
      ($value.StartsWith("'") -and $value.EndsWith("'"))
    )
    if ($quoted) { $value = $value.Substring(1, $value.Length - 2) }
    [Environment]::SetEnvironmentVariable($key, $value)
  }
}
