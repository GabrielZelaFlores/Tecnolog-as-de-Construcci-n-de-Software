# Tienda N-Capas — Arquitectura Layered (N-Layer)

Aplicación web sencilla que demuestra la **arquitectura N-Capas** (Layered Architecture)
basada en el artículo de Mehmet Ozkaya:
https://medium.com/design-microservices-architecture-with-patterns/layered-n-layer-architecture-e15ffdb7fa42

Implementa un catálogo de productos de e-commerce con operaciones CRUD y aplica los
principios **SoC (Separation of Concerns)** y **SOLID** (especialmente *Dependency
Inversion*).

## Proyecto final

La aplicación reúne las tecnologías solicitadas en una sola arquitectura n-capas:

| Tecnología | Implementación |
|---|---|
| Servicios REST | `GET`, `POST`, `PUT` y `DELETE` en `/api/products`, más `POST /api/auth/login`. |
| Web Workers | `public/catalog-worker.js` filtra productos y calcula disponibles en segundo plano; `ProductCatalog` comunica datos con `postMessage`. |
| Llamadas asíncronas | La interfaz usa `fetch` y `async/await` para login y productos. La infraestructura usa operaciones asíncronas para persistir datos. |
| JWT | El login emite un token HS256 de una hora. Todas las rutas de productos exigen `Authorization: Bearer <token>`. |

Además conserva internacionalización, validación regex, consulta meteorológica externa y WebSockets del avance anterior. El servidor WebSocket se inicia con `npm run dev` o `npm start` en un entorno Node.js.

---

## Stack tecnológico

| Capa              | Tecnología                                  |
|-------------------|---------------------------------------------|
| Presentación (UI) | Next.js 16 (App Router) + React 19 + Tailwind + shadcn/ui |
| Presentación (API)| Next.js Route Handlers (REST)               |
| Aplicación        | Casos de uso en TypeScript                  |
| Infraestructura   | Prisma ORM + SQLite                         |
| Dominio           | Entidades e interfaces en TypeScript        |

---

## Estructura de carpetas (N-Capas)

```
src/
├── domain/                          #  CAPA 1: DOMINIO
│   ├── entities/
│   │   └── Product.ts               # Entidad de negocio + reglas (isAvailable, applyDiscount)
│   └── repositories/
│       └── IProductRepository.ts    # Contrato (interface) del repositorio
│
├── infrastructure/                  #  CAPA 2: INFRAESTRUCTURA (Data Access)
│   └── repositories/
│       └── PrismaProductRepository.ts   # Implementación concreta con Prisma
│
├── application/                     #  CAPA 3: APLICACIÓN (Business Logic)
│   ├── dto/
│   │   └── ProductDTO.ts            # Data Transfer Objects + mapper toDTO()
│   └── use-cases/
│       ├── ProductUseCases.ts       # GetAll, GetById, Create, Update, Delete
│       └── index.ts                 # Composition Root: inyecta el repo en los use cases
│
├── presentation/                    #  CAPA 4: PRESENTACIÓN
│   └── components/
│       ├── ProductForm.tsx          # Formulario de alta
│       └── ProductList.tsx          # Grid de tarjetas + eliminar
│
└── app/                             # Punto de entrada Next.js
    ├── page.tsx                     # UI principal que orquesta los componentes
    ├── layout.tsx                   # Layout raíz con Toaster
    └── api/
        └── products/
            ├── route.ts             # GET / POST /api/products
            └── [id]/route.ts        # GET / PUT / DELETE /api/products/:id

prisma/
└── schema.prisma                    # Esquema de la BD (modelo Product)

src/lib/
└── db.ts                            # Cliente Prisma (singleton)
```

###  Flujo de dependencias (Dependency Inversion)

```
Presentación  ──►  Aplicación  ──►  Dominio (interfaces)
                                          ▲
Infraestructura  ─────────────────────────┘  (implementa las interfaces)
```

La capa de **Dominio** no conoce Prisma ni Next.js.
La capa de **Aplicación** recibe el repositorio por inyección (`new CreateProductUseCase(repo)`).
La capa de **Infraestructura** implementa `IProductRepository` usando Prisma.
La capa de **Presentación** solo llama a los casos de uso (o vía HTTP desde el cliente).

---

##  Cómo ejecutar

### Autenticación JWT (avance)

La API de productos exige `Authorization: Bearer <token>` en todas las operaciones.
El token HS256 vence en una hora. La cuenta de demostración se configura localmente;
su contraseña se guarda como hash scrypt y la clave JWT no se sube a Git.

```bash
npm ci
npm run auth:setup   # muestra el correo y una contraseña temporal; crea .env
npm run db:push
npm run dev
```

Si ya existe `.env`, configura `DATABASE_URL`, `AUTH_EMAIL`,
`AUTH_PASSWORD_HASH` y `JWT_SECRET` según `.env.example` sin sobrescribirlo.
En el navegador, ingresa con la cuenta mostrada por `auth:setup`. El token se
mantiene en `sessionStorage` hasta cerrar la pestaña o pulsar **Salir**.

Prueba manual de la API (PowerShell):

```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login `
  -ContentType 'application/json' `
  -Body '{"email":"admin@tienda.local","password":"CONTRASEÑA_MOSTRADA"}'
Invoke-RestMethod -Uri http://localhost:3000/api/products `
  -Headers @{ Authorization = "Bearer $($login.accessToken)" }
```

Con el servidor en ejecución también puedes verificar login, rechazo de tokens
y CRUD con `npm run auth:verify -- CONTRASEÑA_MOSTRADA`.

`POST /api/auth/login` devuelve `accessToken`, `tokenType: "Bearer"` y
`expiresIn: 3600`. Credenciales incorrectas o un token ausente, alterado o vencido
reciben HTTP 401. Las llamadas a productos sin cabecera de autorización reciben 401.

### 1) Requisitos previos

- Node.js 20+ (o Bun)
- SQLite (ya viene embebido, no requiere instalación)

### 2) Instalar dependencias

```bash
cd /home/z/my-project
bun install        # o: npm install
```

### 3) Crear/sincronizar la base de datos

```bash
bun run db:push    # crea el archivo db/custom.db y aplica el schema
```

### 4) Levantar el servidor de desarrollo

```bash
bun run dev        # o: npm run dev
```

Abrir en el navegador: **http://localhost:3000**

> En este sandbox, la URL pública se muestra en el panel "Preview" a la derecha.

### 5) Probar la API REST directamente

```bash
# Listar
curl http://localhost:3000/api/products -H "Authorization: Bearer <token>"

# Crear
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Mouse Logitech","description":"G502 Hero","price":120.0,"stock":10,"category":"Electrónica"}'

# Obtener uno (reemplazar <id>)
curl http://localhost:3000/api/products/<id> -H "Authorization: Bearer <token>"

# Actualizar
curl -X PUT http://localhost:3000/api/products/<id> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"price":99.90}'

# Eliminar
curl -X DELETE http://localhost:3000/api/products/<id> -H "Authorization: Bearer <token>"
```

---

##  Endpoints disponibles

| Método  | Ruta                     | Descripción                 |
|---------|--------------------------|-----------------------------|
| GET     | `/api/products`          | Listar todos los productos  |
| POST    | `/api/products`          | Crear un producto           |
| GET     | `/api/products/:id`      | Obtener un producto por id  |
| PUT     | `/api/products/:id`      | Actualizar un producto      |
| DELETE  | `/api/products/:id`      | Eliminar un producto        |

---

##  Cómo usar la aplicación

1. La página principal muestra el catálogo (al principio, vacío).
2. En el formulario de la izquierda, completa los datos del producto.
3. Pulsa **Agregar producto**. La nueva tarjeta aparecerá a la derecha.
4. Para eliminar, pulsa el icono de papelera en la tarjeta del producto.
5. Pulsa **Recargar** (arriba a la derecha) para volver a consultar la API.

---

##  Scripts disponibles

```bash
bun run dev        # servidor de desarrollo (puerto 3000)
bun run lint       # ESLint
bun run db:push    # sincronizar el schema Prisma con la BD
bun run db:generate# regenerar el cliente Prisma
bun run db:reset   # resetear la BD (¡borra datos!)
```
