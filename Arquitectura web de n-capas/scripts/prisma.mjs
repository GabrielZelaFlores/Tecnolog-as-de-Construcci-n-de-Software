import { closeSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const env = { ...process.env }
let tempDirectory

// El schema engine de Prisma en Windows no inicia desde rutas con caracteres
// no ASCII (por ejemplo, "patiño"). Ejecutarlo desde una ruta temporal evita
// ese fallo sin mover el repositorio ni la base de datos.
if (process.platform === 'win32' && /[^\x00-\x7F]/.test(process.cwd()) && !env.PRISMA_SCHEMA_ENGINE_BINARY) {
  tempDirectory = mkdtempSync(join(tmpdir(), 'tienda-prisma-'))
  const binary = join(tempDirectory, 'schema-engine-windows.exe')
  copyFileSync(join(process.cwd(), 'node_modules', '@prisma', 'engines', 'schema-engine-windows.exe'), binary)
  env.PRISMA_SCHEMA_ENGINE_BINARY = binary

  // Prisma puede modificar una SQLite existente en esta ruta, pero falla al crearla.
  // Crear el archivo vacío primero permite ejecutar db push tras una clonación nueva.
  if (process.argv[2] === 'db' && process.argv[3] === 'push') {
    const envFile = existsSync('.env') ? readFileSync('.env', 'utf8') : ''
    const configuredUrl = env.DATABASE_URL ?? /^DATABASE_URL=["']?([^"'\r\n]+)["']?/m.exec(envFile)?.[1]
    if (configuredUrl?.startsWith('file:')) {
      const dbPath = resolve('prisma', configuredUrl.slice(5))
      mkdirSync(dirname(dbPath), { recursive: true })
      closeSync(openSync(dbPath, 'a'))
    }
  }
}

try {
  const result = spawnSync(
    process.execPath,
    [join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js'), ...process.argv.slice(2)],
    { stdio: 'inherit', env },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  if (tempDirectory) rmSync(tempDirectory, { recursive: true, force: true })
}
