import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 20 || (major === 20 && minor < 9)) {
  console.error('Este proyecto requiere Node.js 20.9 o superior.')
  process.exit(1)
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

console.log('\n1/3 Instalando dependencias. La primera vez puede tardar varios minutos...')
if (!process.env.npm_execpath) {
  console.error('Ejecuta este instalador mediante npm run setup (en Windows: npm.cmd run setup).')
  process.exit(1)
}
run(process.execPath, [process.env.npm_execpath, 'ci'])

let credentials = ''
const existingEnv = existsSync('.env')
if (!existingEnv) {
  console.log('\n2/3 Creando la cuenta local de demostración...')
  const result = spawnSync(process.execPath, ['scripts/setup-auth.mjs'], { encoding: 'utf8' })
  if (result.status !== 0) {
    process.stderr.write(result.stderr || 'No se pudo crear .env\n')
    process.exit(result.status ?? 1)
  }
  credentials = result.stdout
} else {
  console.log('\n2/3 Conservando el archivo .env existente...')
  const contents = readFileSync('.env', 'utf8')
  const missing = ['DATABASE_URL', 'AUTH_EMAIL', 'AUTH_PASSWORD_HASH', 'JWT_SECRET']
    .filter((name) => !new RegExp(`^${name}=[^\\r\\n]+`, 'm').test(contents))
  if (missing.length) {
    console.error(`Faltan estas variables en .env: ${missing.join(', ')}`)
    process.exit(1)
  }
}

console.log('\n3/3 Preparando la base de datos...')
const database = spawnSync(process.execPath, ['scripts/prisma.mjs', 'db', 'push'], {
  stdio: 'inherit',
})
if (database.error) throw database.error
if (database.status !== 0) {
  if (credentials) process.stdout.write(credentials)
  process.exit(database.status ?? 1)
}

console.log('\nInstalación terminada.')
if (credentials) {
  process.stdout.write(credentials)
  console.log('Anota la contraseña temporal: solo se muestra al crear .env.')
} else {
  console.log('Usa la cuenta y contraseña que ya configuraste en .env.')
}
console.log(`Inicia la aplicación con ${process.platform === 'win32' ? 'npm.cmd run dev' : 'npm run dev'} y abre http://localhost:3000\n`)
