# Tecnologías de Construcción de Software

Proyecto académico: catálogo CRUD construido con Next.js, TypeScript y
arquitectura N-Capas. La aplicación usa Prisma/SQLite durante el desarrollo y
Netlify Blobs cuando se publica en Netlify.

El proyecto final integra servicios REST, Web Workers para filtrar el catálogo,
llamadas asíncronas y autenticación JWT. También conserva internacionalización,
validación regex, servicio meteorológico y WebSockets para uso local con Node.js.

- Aplicación: [`Arquitectura web de n-capas`](./Arquitectura%20web%20de%20n-capas)
- Pasos de publicación y evidencias: [`ENTREGA_NETLIFY.md`](./ENTREGA_NETLIFY.md)

## Inicio rápido en otra PC con Windows

Instala Node.js 20.9 o superior. Descarga este repositorio como ZIP y descomprímelo.
Abre PowerShell dentro de la carpeta `Arquitectura web de n-capas` y ejecuta:

```powershell
npm.cmd run setup
npm.cmd run dev
```

Anota el correo y la contraseña temporal que muestra `setup`; luego abre
**http://localhost:3000** e inicia sesión. [Instrucciones completas](./Arquitectura%20web%20de%20n-capas/README.md#instalar-y-ejecutar-en-otra-pc-windows).
