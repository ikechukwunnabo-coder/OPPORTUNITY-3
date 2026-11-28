import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(process.cwd(), '..')
const envFile = path.join(root, '.env')

export default async function globalSetup() {
  if (existsSync(envFile)) {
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

  const bundledPython = path.join(root, '.venv', 'Scripts', 'python.exe')
  const python =
    process.env.E2E_PYTHON ||
    (existsSync(bundledPython)
      ? bundledPython
      : process.platform === 'win32'
        ? 'python'
        : 'python3')
  const managePy = path.join(root, 'backend', 'manage.py')

  const output = execFileSync(python, [managePy, 'seed_e2e_data', '--force'], {
    cwd: path.join(root, 'backend'),
    env: process.env,
    encoding: 'utf8',
  })

  const state = JSON.parse(output.trim().split(/\r?\n/).at(-1) ?? '{}')
  const origin = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173'
  const authDir = path.join(process.cwd(), 'e2e', '.auth')
  mkdirSync(authDir, { recursive: true })

  writeFileSync(path.join(authDir, 'state.json'), JSON.stringify(state))

  for (const key of ['owner', 'other', 'onboarding']) {
    const actor = state[key]
    writeFileSync(
      path.join(authDir, `${key}.json`),
      JSON.stringify({
        cookies: [],
        origins: [
          {
            origin,
            localStorage: [
              { name: 'smartbiz.token', value: actor.token },
              {
                name: 'smartbiz.user',
                value: JSON.stringify({
                  id: actor.user_id,
                  email: actor.email,
                  username: actor.username,
                  email_verified: true,
                }),
              },
            ],
          },
        ],
      }),
    )
  }
}
