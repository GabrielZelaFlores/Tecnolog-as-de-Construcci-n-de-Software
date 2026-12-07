import { randomBytes, scryptSync } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'

const email = 'admin@tienda.local'
const password = randomBytes(18).toString('base64url')
const salt = randomBytes(16).toString('hex')
const hash = scryptSync(password, salt, 64).toString('hex')
const secret = randomBytes(48).toString('base64url')

await mkdir('db', { recursive: true })
try {
  await writeFile('.env', [
    'DATABASE_URL="file:../db/custom.db"',
    `AUTH_EMAIL="${email}"`,
    `AUTH_PASSWORD_HASH="${salt}:${hash}"`,
    `JWT_SECRET="${secret}"`,
    '',
  ].join('\n'), { flag: 'wx' })
} catch (error) {
  if (error.code === 'EEXIST') {
    console.error('.env ya existe. Configura sus valores manualmente para conservar los datos actuales.')
    process.exitCode = 1
  } else {
    throw error
  }
}

if (!process.exitCode) {
  console.log(`Cuenta de demostración: ${email}`)
  console.log(`Contraseña temporal: ${password}`)
  console.log('Credenciales guardadas en .env (fuera de Git).')
}
