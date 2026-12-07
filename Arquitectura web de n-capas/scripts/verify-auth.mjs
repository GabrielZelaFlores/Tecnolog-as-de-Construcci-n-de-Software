const password = process.argv[2]
if (!password) {
  console.error('Uso: npm run auth:verify -- <contraseña mostrada por auth:setup>')
  process.exit(1)
}

const base = process.env.BASE_URL ?? 'http://localhost:3000'
const json = { 'Content-Type': 'application/json' }
const loginBody = (value) => JSON.stringify({ email: 'admin@tienda.local', password: value })
const check = (label, actual, expected) => {
  if (actual !== expected) throw new Error(`${label}: se esperaba ${expected}, se obtuvo ${actual}`)
  console.log(`${label}: HTTP ${actual} ✓`)
}

const noToken = await fetch(`${base}/api/products`)
check('GET sin token', noToken.status, 401)
check('API raíz sin token', (await fetch(`${base}/api`)).status, 401)

const badLogin = await fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: json, body: loginBody('contraseña incorrecta'),
})
check('Login incorrecto', badLogin.status, 401)

const login = await fetch(`${base}/api/auth/login`, {
  method: 'POST', headers: json, body: loginBody(password),
})
check('Login correcto', login.status, 200)
const { accessToken } = await login.json()
if (!accessToken) throw new Error('El login no devolvió accessToken')

const authorized = { Authorization: `Bearer ${accessToken}` }
check('API raíz con token', (await fetch(`${base}/api`, { headers: authorized })).status, 200)
const invalid = await fetch(`${base}/api/products`, {
  headers: { Authorization: `Bearer ${accessToken}alterado` },
})
check('Token alterado', invalid.status, 401)

const list = await fetch(`${base}/api/products`, { headers: authorized })
check('GET con token', list.status, 200)

const unauthorizedPost = await fetch(`${base}/api/products`, {
  method: 'POST', headers: json, body: '{}',
})
check('POST sin token', unauthorizedPost.status, 401)

const create = await fetch(`${base}/api/products`, {
  method: 'POST',
  headers: { ...json, ...authorized },
  body: JSON.stringify({ name: 'Prueba JWT', price: 10, stock: 1, category: 'General' }),
})
check('POST con token', create.status, 201)
const { data: product } = await create.json()

try {
  check('GET por ID sin token', (await fetch(`${base}/api/products/${product.id}`)).status, 401)
  check('GET por ID con token', (await fetch(`${base}/api/products/${product.id}`, { headers: authorized })).status, 200)
  check('PUT sin token', (await fetch(`${base}/api/products/${product.id}`, { method: 'PUT', headers: json, body: '{}' })).status, 401)
  check('PUT con token', (await fetch(`${base}/api/products/${product.id}`, { method: 'PUT', headers: { ...json, ...authorized }, body: JSON.stringify({ price: 12 }) })).status, 200)
  check('DELETE sin token', (await fetch(`${base}/api/products/${product.id}`, { method: 'DELETE' })).status, 401)
} finally {
  check('DELETE con token', (await fetch(`${base}/api/products/${product.id}`, { method: 'DELETE', headers: authorized })).status, 200)
}
