import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { loadEnv, pythonCommand, root } from './env.mjs'

loadEnv()

process.env.DJANGO_DEV_PORT = process.env.DJANGO_DEV_PORT || '8001'
const python = pythonCommand()
const managePy = path.join(root, 'backend', 'manage.py')
const port = process.env.DJANGO_DEV_PORT

const migrate = spawnSync(python, [managePy, 'migrate', '--noinput'], {
  cwd: path.join(root, 'backend'),
  env: process.env,
  stdio: 'inherit',
})

if (migrate.status !== 0) process.exit(migrate.status ?? 1)

const server = spawn(python, [managePy, 'runserver', `0.0.0.0:${port}`, '--noreload'], {
  cwd: path.join(root, 'backend'),
  env: process.env,
  stdio: 'inherit',
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.kill(signal)
    process.exit(0)
  })
}

server.on('exit', (code) => process.exit(code ?? 0))
