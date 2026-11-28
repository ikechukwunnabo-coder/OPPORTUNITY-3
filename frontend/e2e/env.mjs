import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

export const root = path.resolve(process.cwd(), '..')

export function loadEnv() {
  const envFile = path.join(root, '.env')
  if (!existsSync(envFile)) return

  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=\s][^=]*)=(.*)$/)
    if (!match) continue
    const key = match[1].trim()
    let value = match[2].trim()
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1)
    }
    process.env[key] = value
  }
}

export function pythonCommand() {
  const bundledPython = path.join(root, '.venv', 'Scripts', 'python.exe')
  return (
    process.env.E2E_PYTHON ||
    (existsSync(bundledPython)
      ? bundledPython
      : process.platform === 'win32'
        ? 'python'
        : 'python3')
  )
}
