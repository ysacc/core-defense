# Entrega local — Next.js e infraestructura

## Alcance implementado

- Next.js 16 sirve la portada en Vercel. El HTML de portada se genera con el builder existente, preservando metadatos, scripts y catálogo.
- Las páginas internas, juegos, SEO y caché PWA permanecen como archivos estáticos. Next reescribe las URLs con barra final hacia esos archivos.
- Fastify, Neon Auth, Postgres y los contratos HTTP no cambiaron. Vercel conserva los rewrites existentes de API e identidad.
- El proxy de `/api/*` en desarrollo apunta únicamente a `localhost:3000`. El sitio de desarrollo usa `localhost:3001`.
- Vercel es el destino de producción documentado. `amplify.yml` se conserva porque su uso no se verificó.

## Comandos locales

Desde la raíz, con Node.js 22 o posterior:

```sh
npm ci
npm run dev
npm run build
```

`npm run dev` sirve Next en `http://localhost:3001`; para usar `/api/*`, inicia el backend local en el puerto 3000 con una base de desarrollo configurada en `backend/.env`. No uses credenciales de producción.

Después de compilar desde la raíz, desde `backend/`:

```sh
npm test
npm run test:e2e
```

Playwright necesita Chromium (`npx playwright install chromium`). `npm run test:e2e` inicia el build Next local en el puerto 3175.

## Datos y contratos

No se añadieron migraciones, cambios de esquema ni cambios de API. Para las rutas y contratos vigentes, consulta [backend/README.md](../../backend/README.md). No se incluyen valores secretos en esta entrega.

## Verificación completada

- Build local con `VERCEL=1 npm run build`.
- Suite backend: 51 aprobadas.
- Suite Playwright bajo Next: 61 aprobadas, 1 omitida por fixture opcional.
- Auditorías npm de raíz y backend: cero vulnerabilidades reportadas.
- Sin pruebas de producción o conexión a bases de datos reales.

## Reversión

No se alteraron datos ni servicios externos. La reversión de código consiste en revertir el commit de esta migración una vez que exista; no hay migración SQL que revertir. No se ha desplegado ningún cambio, así que no hay una versión de producción que restaurar por esta tarea.

## Checklist antes de publicar

- Confirmar si Amplify sigue activo antes de retirarlo o alinearlo.
- Revisar una Preview de Vercel con Node compatible y verificar `/`, `/inicio/`, `/juegos/`, `/invite/`, `/api/*`, `/identity/*`, headers y PWA.
- Verificar OTP y permisos de API con credenciales de prueba aisladas; no se ejecutó esa validación remota.
- Confirmar la selección de los cambios locales a incluir en el commit. El árbol contenía cambios previos del usuario, que se preservaron y no se publicaron.
- Obtener autorización específica para commit y push; la aprobación de cierre de esta etapa no los ejecuta.

## Estado

La rama continúa en `main`, alineada con `origin/main` en la última comprobación. No se hizo commit, push ni despliegue. La migración de páginas internas a Next queda como trabajo futuro, no como parte de esta entrega.
