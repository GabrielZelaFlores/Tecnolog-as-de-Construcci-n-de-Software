import { scryptSync, timingSafeEqual } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { NextRequest, NextResponse } from 'next/server'

const issuer = 'tienda-n-capas'
const audience = 'tienda-n-capas-api'

function jwtKey() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET debe contener al menos 32 caracteres')
  }
  return new TextEncoder().encode(secret)
}

export function validCredentials(email: unknown, password: unknown) {
  const storedEmail = process.env.AUTH_EMAIL
  const storedHash = process.env.AUTH_PASSWORD_HASH
  if (typeof email !== 'string' || typeof password !== 'string' || !storedEmail || !storedHash) {
    return false
  }

  const [salt, hash] = storedHash.split(':')
  if (!salt || !hash || !/^[a-f0-9]{128}$/i.test(hash)) return false

  const submitted = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  const samePassword = timingSafeEqual(submitted, expected)
  const sameEmail = email.trim().toLowerCase() === storedEmail.toLowerCase()
  return sameEmail && samePassword
}

export async function createAccessToken(email: string) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(email)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(jwtKey())
}

export async function requireBearerToken(req: NextRequest) {
  const header = req.headers.get('authorization')
  const match = /^Bearer ([^\s]+)$/i.exec(header ?? '')
  if (match) {
    try {
      await jwtVerify(match[1], jwtKey(), { issuer, audience, algorithms: ['HS256'] })
      return null
    } catch {
      // Token expirado, alterado o con firma incorrecta.
    }
  }
  return NextResponse.json(
    { error: 'Token bearer ausente o inválido' },
    { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } },
  )
}
