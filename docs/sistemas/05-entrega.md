# Entrega local — Next.js e infraestructura

## Addendum — preparación de la revisión actual (2026-12-09)

Esta actualización se refiere al seguimiento local del acceso compartido. Los commits previos documentados más abajo no incluyen estos cambios locales:

| Repositorio | Rama / HEAD confirmado | Cambios locales de este seguimiento |
| --- | --- | --- |
| `ysacc/core-defense` | `main` / `a6303ed` | Asset compartido, builder, pantallas/juegos, pruebas y documentación. `AGENTS.md` sin seguimiento se conserva y no se incluye. |
| `ysacc/nexodistrito-home` | `work/shared-sso-local` / `a4bb903` | HTML y README apuntan al asset de Games. |
| `ysacc/nexodistrito-news` | `work/shared-sso-local` / `2662cfe` | Layout apunta al asset de Games. |
| `ysacc/nexodistrito-wiki` | `main` / `d52fbac` | Layout compartido Anime/Manga apunta al asset de Games. |
| `ysacc/wikigames` | `work/shared-sso-local` / `9c20e5d` | Generador apunta al asset de Games. |

Al redactar esta preparación, antes de la autorización final, los cambios de la tabla seguían sin commit, push o despliegue. Los informes se actualizaron en [03-qa.md](./03-qa.md) y [04-seguridad.md](./04-seguridad.md). El estado posterior está registrado a continuación.

### Verificación remota y secuencia de salida

- Comprobado: `https://games.nexodistrito.lat/nexo-common.js?v=3` responde HTTP 404. La causa inmediata es que el asset servido por Core aún no está publicado en producción.
- Primero publicar Core Defense y comprobar que el asset devuelve HTTP 200 con contenido JavaScript. No actualizar los consumidores antes de ese control.
- Luego publicar Home, Noticias, Anime/Manga y WikiGames con sus referencias a `games.nexodistrito.lat/nexo-common.js?v=3`; comprobar cabecera, inicio/cierre de sesión, retorno permitido y rechazo de retorno externo en cada dominio.
- El smoke test de sesión productivo requiere una cuenta de prueba habilitada por el operador. No enviar contraseñas o tokens por chat. Si no hay una cuenta disponible, marcar esa validación como pendiente.
- No cambiar DNS, visibilidad, esquema de base de datos, proveedores ni configuración de GTM en esta salida.
- Rollback: restaurar en cada proyecto la versión de despliegue anterior; para el asset, volver a la versión anterior de Core. No revertir commits históricos ni el `AGENTS.md` sin autorización.

En ese corte previo a la autorización final, la solicitud de publicación seguía pendiente; no se había ejecutado push ni despliegue de los cambios locales.

## Addendum — publicación y smoke de producción (2026-12-09)

Commits publicados en `main`:

| Repositorio | Commit |
| --- | --- |
| `ysacc/core-defense` | `487b620` |
| `ysacc/nexodistrito-home` | `013a290` |
| `ysacc/nexodistrito-news` | `452e144` |
| `ysacc/nexodistrito-wiki` | `70ef204` |
| `ysacc/wikigames` | `31c6b2b` |

GitHub confirmó los cinco commits en `main`. El primer push de Noticias y WikiGames con la credencial Git local fue rechazado; la publicación se completó mediante la conexión Git autenticada disponible, sin token en el chat ni cambios forzados. `AGENTS.md` no se incluyó y permanece sin seguimiento en Core Defense.

Verificación HTTP posterior:

| Sitio | Estado |
| --- | --- |
| `https://games.nexodistrito.lat/nexo-common.js?v=3` | HTTP 200, JavaScript |
| Home, Games, News, Anime, Manga y WikiGames | HTTP 200; HTML incluye la referencia al asset v3 |
| UI del login en navegador | «Iniciar sesión» visible en WikiGames y Manga, tras resolver la sesión anónima |

No se introdujeron variables nuevas ni se generó `.env`. El smoke no inició sesión ni verificó credenciales reales; para cerrar ese caso hace falta una cuenta de prueba del operador. La configuración de producción permanece en Vercel/Neon, no en archivos locales.

Reversión: revertir individualmente los commits indicados en orden inverso dentro de sus repositorios y restaurar el deployment anterior si el proveedor no lo hace automáticamente. No usar force push, no revertir `AGENTS.md`, no cambiar DNS ni base de datos. El asset central se publicó primero y fue comprobado antes de publicar los consumidores.

## Estado previo — entrega base e inventario (2026-12-09)

Esta sección registra el estado de la entrega base antes del seguimiento de acceso compartido y de su publicación. El resultado actual está en los addenda anteriores.

Esta sección consolida el estado anterior a la publicación del seguimiento de acceso compartido. En ese corte, el 2026-12-09, las ramas de revisión se habían empujado a `main` mediante fast-forward, sin `--force`; GitHub confirmó las cabezas que aparecen en la tabla. No se creó PR ni se cambió DNS. El despliegue automático no se había verificado todavía. El `AGENTS.md` sin seguimiento en `core-defense` se conserva y no se incluye.

### Repositorios, ramas y commits locales

| Repositorio | Dominio previsto | Rama de revisión subida | `main` remoto confirmado |
| --- | --- | --- | --- |
| `ysacc/core-defense` | `games.nexodistrito.lat` | `work/shared-sso-local` | `3c239f4`; incorpora `origin/main` `ceb8f26` mediante el merge `524069b`. |
| `ysacc/nexodistrito-home` | `nexodistrito.lat` | `work/shared-sso-local` | `a4bb903`. |
| `ysacc/nexodistrito-news` | `news.nexodistrito.lat` | `work/shared-sso-local` | `2662cfe`. |
| `ysacc/nexodistrito-wiki` | `anime.nexodistrito.lat`, `manga.nexodistrito.lat` | `work/shared-sso-local` | `d52fbac`. |
| `ysacc/wikigames` | `wikigames.nexodistrito.lat` | `work/shared-sso-local` | `9c20e5d`. |

Se hizo `fetch` de `origin` en los cinco repositorios. En Core Defense se integraron tres commits recibidos de `main`; en los otros repositorios `origin/main` ya era ancestro de la rama de revisión. GitHub confirmó que `main` y `work/shared-sso-local` apuntan a las cabezas indicadas al terminar. No se validaron dashboards de Vercel, DNS ni despliegues vigentes.

Commits de la entrega local:

- Core Defense: `a98e080`, `cecce5a`, `8d91661`, `995dc77`, `01440e6`, `3bf556b`, `8d178b0`, `5060510`, `f044a1c`, `a69417b`; merge de `origin/main`: `524069b`.
- Home: `6fd17d2`, `21e63c6`.
- Noticias: `e2a534c`.
- Anime/Manga: `b58e111`, `360ede8`.
- WikiGames: `78064d9`.

### Arquitectura y contratos vigentes

- Home es una aplicación estática independiente. Arcade Nexus conserva Next.js, páginas estáticas, Fastify, Neon Auth y PostgreSQL. Noticias y la app compartida Anime/Manga usan Next.js; WikiGames genera un sitio estático con Node.js.
- `/identity/` es un proxy de Neon Auth implementado en Arcade Nexus y reenviado por las aplicaciones. Solo acepta las operaciones enumeradas en [backend/README.md](../../backend/README.md); las respuestas son `private, no-store`. En producción la cookie de sesión se comparte en `.nexodistrito.lat` con `Path=/identity`; las previews usan cookie host-only. El cliente no guarda tokens en `localStorage`.
- El proxy de `/api/` conserva los contratos de Arcade Nexus; el progreso, Wallet, compras, rankings y juegos no recibieron cambios de esquema en esta entrega.
- La API editorial Anime expone `GET /api/v1/anime/catalog`, `/search` y `/:id`. Usa slug editorial estable; devuelve metadatos disponibles y paginación con límite máximo de 50. Manga y hosts no autorizados reciben 404. La API no consulta Anime1V, no habilita CORS ni sirve streams o descargas.
- El consentimiento mantiene opciones separadas de analítica y publicidad, con las opciones «Solo necesarias», «Aceptar opcionales» y «Configurar», y permite cambiar la elección desde Privacidad. El código confirma el contenedor `GTM-T5SSLH97`; no se encontró un ID de medición GA4 en los repositorios ni se verificó la configuración activa del contenedor. No afirmar que GA4 está midiendo hasta confirmarlo en GTM.
- La recompensa diaria existente acredita en servidor mediante Nexus Wallet; las pruebas cubren la acreditación única. No se conceden puntos por visitas o clics publicitarios.

### Configuración

Nombres de variables requeridas u opcionales detectadas; no se incluyen valores:

- Backend local: `DATABASE_URL`, `NEON_AUTH_URL`, `APP_ORIGIN`, `PORT`.
- Neon Function: `DATABASE_URL_UNPOOLED`, `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `APP_ORIGIN`.
- Portal/build: `PUBLIC_NEON_AUTH_URL`, `PUBLIC_SITE_ORIGIN`, `PUBLIC_ROBOTS_NOINDEX`.
- Wiki/afiliación: `CDJAPAN_AFFILIATE_URL`.
- WikiGames: `SITE_URL`.
- Pruebas: `NEXUS_TEST_URL`, `CHROMIUM_PATH`, `NEXUS_PARTNER_FIXTURE`.
- Configuración comercial existente: `ADSENSE_DISPLAY_CLIENT`, `ADSENSE_DISPLAY_ENABLED`, `ADSTERRA_DISPLAY_ENABLED`, `ADSTERRA_BANNER_300X250`, `ADSTERRA_BANNER_468X60`, `PUBLIC_ADSENSE_PUBLISHER_ID`, `PUBLIC_ADSENSE_SITE_HOST`, `PUBLIC_PARTNER_PILOT`, `PUBLIC_PARTNER_GAMES`.

Las variables deben configurarse en el entorno local o el administrador de secretos del proveedor, nunca en el navegador, el repositorio o este informe. Las variables de pruebas opcionales no son requisitos de producción.

### Ejecución y evidencia local

Requisitos: Node.js 22 o posterior; instala dependencias con `npm ci` en cada aplicación Node. Core Defense se inicia desde la raíz con `npm run dev`; el backend de desarrollo requiere configuración aislada en `backend/.env`. No apuntar a producción.

| Proyecto | Comprobación local registrada |
| --- | --- |
| Core Defense backend | Tras integrar `origin/main`, `npm test`: 53/53 aprobadas. |
| Core Defense Playwright | Tras integrar `origin/main`: 71 aprobadas, 1 omitida por el fixture sintético opcional de Playgama (`NEXUS_PARTNER_FIXTURE=1`). |
| Core Defense / Next | Tras integrar `origin/main`, `npm run build`: portal y Next aprobados. |
| Noticias | Build local aprobado. |
| Anime/Manga | Pruebas (4), `npm run check` y build aprobados. |
| WikiGames | Build local aprobado. |
| Flujos compartidos | Cuenta y consentimiento probados con Auth/API simulados en seis sitios; `returnTo` externo rechazado. No se usaron cuentas reales. |
| Responsive | Noticias, Anime y Manga comprobados localmente a 390 px y 1440 px, sin desbordamiento horizontal. |

Las pruebas de identidad, anuncios y Playgama son sintéticas cuando así se indica. No se ejecutó en esta etapa una autenticación real entre dominios, una entrega real de anuncios, una atribución confirmada por Playgama ni una prueba contra GA4. El build local no equivale a Preview o producción.

### Riesgos y bloqueos antes de producción

1. Los cambios ya están en `main`. Verificar los despliegues automáticos de Vercel y ejecutar smoke tests por dominio antes de declarar producción validada.
2. Verificar con cuentas de prueba que Neon Auth comparte sesión y cierre entre los seis dominios; confirmar límites antiabuso de Neon Auth y protección de las dos previews permitidas.
3. Confirmar inventario DNS y control de cada subdominio, dado el alcance de la cookie compartida.
4. Confirmar ID GA4, consentimiento, una sola emisión de `page_view` y eventos en cada sitio usando Preview de GTM. Actualmente solo está verificado el ID del contenedor en el código.
5. Adsterra/AdSense: configuración, solicitud, respuesta con inventario y anuncio visible son verificaciones distintas; no se comprobó ninguna entrega real ni ingreso. Mantener integraciones desactivadas hasta autorización y prueba.
6. Playgama: ejecutar el fixture sintético; no confundirlo con impresiones o partidas atribuidas por el proveedor.
7. Anime1V y el backend común no están implementados. Antes de integrar Anime1V falta comprobar servicio, licencia, mantenimiento, payload y derechos de uso.
8. Yape depende del QR oficial; no se añadió ni se verificó.
9. No se realizaron backups ni pruebas de restauración. Esta entrega no cambia el esquema de base de datos; cualquier migración posterior requiere backup y plan de reversión propios.

### Reversión y lista de salida

No hay migraciones que revertir ni despliegues de esta entrega que restaurar. Si se autoriza el rollback de código, revertir commits individuales en orden inverso dentro de cada repositorio, sin `reset` ni eliminar cambios ajenos. El árbol de Core Defense también contiene `AGENTS.md` sin seguimiento: mantenerlo fuera.

Verificación posterior pendiente: revisar el estado de cada despliegue automático de Vercel; ejecutar smoke tests por dominio; probar identidad y consentimiento con cuentas aisladas; validar retornos permitidos/no permitidos; confirmar Analytics y proveedores en sus paneles; verificar versión anterior y procedimiento de rollback. El push a `main` no confirma por sí solo que los sitios se hayan desplegado o funcionen en producción.

## Registro histórico previo a la entrega de identidad

Las secciones siguientes se conservan como evidencia de etapas anteriores. Sus conteos, ramas, riesgos y afirmaciones de alcance son históricos y quedan supersedidos por el estado vigente anterior.

### Alcance implementado (registro histórico)

- Next.js 16 sirve la portada en Vercel. El HTML de portada se genera con el builder existente, preservando metadatos, scripts y catálogo.
- Las páginas internas, juegos, SEO y caché PWA permanecen como archivos estáticos. Next reescribe las URLs con barra final hacia esos archivos.
- Fastify, Neon Auth, Postgres y los contratos HTTP no cambiaron. Vercel conserva los rewrites existentes de API e identidad.
- El proxy de `/api/*` en desarrollo apunta únicamente a `localhost:3000`. El sitio de desarrollo usa `localhost:3001`.
- Vercel es el destino de producción documentado. `amplify.yml` se conserva porque su uso no se verificó.

### Comandos locales (registro histórico)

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

### Datos y contratos (registro histórico)

No se añadieron migraciones, cambios de esquema ni cambios de API. Para las rutas y contratos vigentes, consulta [backend/README.md](../../backend/README.md). No se incluyen valores secretos en esta entrega.

### Verificación completada (registro histórico)

- Build local con `VERCEL=1 npm run build`.
- Suite backend: 51 aprobadas.
- Suite Playwright bajo Next: 61 aprobadas, 1 omitida por fixture opcional.
- Auditorías npm de raíz y backend: cero vulnerabilidades reportadas.
- Sin pruebas de producción o conexión a bases de datos reales.

### Reversión (registro histórico)

No se alteraron datos ni servicios externos. La reversión de código consiste en revertir el commit de esta migración una vez que exista; no hay migración SQL que revertir. No se ha desplegado ningún cambio, así que no hay una versión de producción que restaurar por esta tarea.

### Checklist antes de publicar (registro histórico)

- Confirmar si Amplify sigue activo antes de retirarlo o alinearlo.
- Revisar una Preview de Vercel con Node compatible y verificar `/`, `/inicio/`, `/juegos/`, `/invite/`, `/api/*`, `/identity/*`, headers y PWA.
- Verificar OTP y permisos de API con credenciales de prueba aisladas; no se ejecutó esa validación remota.
- Confirmar la selección de los cambios locales a incluir en el commit. El árbol contenía cambios previos del usuario, que se preservaron y no se publicaron.
- Obtener autorización específica para commit y push; la aprobación de cierre de esta etapa no los ejecuta.

### Estado (registro histórico)

La migración de la portada descrita arriba quedó local y no se desplegó. El estado actual de las mejoras de Anime y monetización se detalla en el addendum siguiente.

### Addendum histórico — Anime y monetización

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
