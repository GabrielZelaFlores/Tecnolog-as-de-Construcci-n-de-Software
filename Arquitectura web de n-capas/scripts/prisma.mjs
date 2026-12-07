import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
