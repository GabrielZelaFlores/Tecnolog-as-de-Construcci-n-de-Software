import { NextRequest, NextResponse } from 'next/server'
import { createAccessToken, validCredentials } from '@/lib/auth'

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const credentials = body as { email?: unknown; password?: unknown } | null
  if (!validCredentials(credentials?.email, credentials?.password)) {
    return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 })
  }

  try {
    const accessToken = await createAccessToken(credentials!.email as string)
    return NextResponse.json({ accessToken, tokenType: 'Bearer', expiresIn: 3600 })
  } catch {
    return NextResponse.json({ error: 'Autenticación no configurada' }, { status: 500 })
  }
}
