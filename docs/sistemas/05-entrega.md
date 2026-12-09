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

La migración de la portada descrita arriba quedó local y no se desplegó. El estado actual de las mejoras de Anime y monetización se detalla en el addendum siguiente.

## Addendum — entrega local de Anime y monetización

### Repositorios y commits

Los cambios están en ramas locales separadas:

| Repositorio | Rama | Commits |
| --- | --- | --- |
| `ysacc/core-defense` | `work/monetization-local-improvements` | `a98e080` diagnóstico de anuncios; `cecce5a` expectativa de WikiGames en Playwright; `8d91661` reportes QA/seguridad. |
| `nexodistrito-wiki` | `work/anime-v1-contract` | `b58e111` API editorial versionada de Anime. |

No se hizo push, PR, despliegue, cambio DNS, migración de datos ni cambio de credenciales. En `core-defense` permanece sin seguimiento el `AGENTS.md` preexistente; no forma parte de estos commits.

### Contrato y configuración

`nexodistrito-wiki` expone en la edición Anime:

- `GET /api/v1/anime/catalog?page=1&limit=12&genre=Fantasía`
- `GET /api/v1/anime/search?q=Frieren&page=1&limit=12`
- `GET /api/v1/anime/:id`

El contrato devuelve `source`, `id`, `title`, `coverUrl`, `synopsis`, `genres`, `detailUrl` y, en colecciones, `pagination`. `id` es el slug editorial. `limit` admite 1–50; `q`, 2–100 caracteres. Los errores siguen `{ "error": { "code": "...", "message": "..." } }`; respuestas válidas usan caché pública breve y errores `no-store`. La edición Manga responde 404. La API no configura CORS ni consulta Anime1V.

No se añadieron variables de entorno ni dependencias comerciales nuevas. La fuente es el catálogo editorial ya existente. Anime1V queda bloqueado hasta verificar un servicio operativo, sus campos reales y autorización para usar los datos; no se habilitan streams ni descargas.

En Arcade Nexus, el navegador conserva los controles actuales de consentimiento, GPC y beneficio sin anuncios. Los estados de configuración, carga y errores se exponen en `data-ad-state` / `data-ad-reason` y mediante `nexus:ad-status`, sin contabilizar impresiones. El script cargado de Adsterra no demuestra que haya inventario.

### Verificación local

- `npm --prefix backend test`: 51 aprobadas.
- `npm --prefix backend run test:e2e`: 65 aprobadas, 1 omitida por requerir `NEXUS_PARTNER_FIXTURE=1`.
- `nexodistrito-wiki`: `npm test` (4 aprobadas), `npm run check` y `npm run build` aprobados.
- Smoke HTTP en servidor local temporal: catálogo, búsqueda y ficha Anime devolvieron 200; el catálogo con host Manga devolvió 404. El servidor de prueba se detuvo.
- Las pruebas de anuncios interceptaron las solicitudes con fixtures. No se cargó un proveedor real ni se verificaron ingresos o impresiones. No hay URL de Preview publicada.

### Riesgos y límites de salida

- Hallazgo bajo: la selección de edición existente trata hosts desconocidos como Anime, así que previews/aliases pueden leer el catálogo público. Si se exige exclusividad de dominio, definir la allowlist antes de producción.
- Sin evidencia de entrega real de Adsterra/AdSense o métricas de ingresos verificadas.
- El backend compartido y el adaptador Anime1V no están implementados. El contrato de Anime es local a la app Next y editorial.
- No se verificaron autenticación/escrituras reales contra Neon, preview de Vercel ni comportamiento de producción.

### Reversión

No hay migraciones ni estado remoto que revertir. Los commits son reversibles individualmente: revertir `b58e111` en `nexodistrito-wiki`; en `core-defense`, revertir `8d91661`, `cecce5a` y `a98e080` en orden inverso. No usar reset ni retirar el cambio upstream `c75cec3` de WikiGames.

### Checklist antes de publicar

- Acordar si los hosts de Preview deben servir el catálogo Anime; restringirlos si la política exige solo dominios canónicos.
- Ejecutar estos commits en una Preview aislada y repetir los smoke tests por host Anime/Manga.
- Verificar entrega con el panel/documentación oficial del proveedor en un entorno autorizado, sin tratar carga de script como impresión.
- Mantener desactivada cualquier integración nueva hasta aprobar y configurar el proveedor; no publicar Anime1V sin verificar derechos y payload.
- Confirmar rollback por commit y obtener autorización específica para push y despliegue. Esta entrega no los autoriza.
