# Módulo Roblox

El catálogo único está en `roblox/catalog.mjs`. Contiene los cinco Place ID, Universe ID y creador 1516267325 contrastados con las API públicas de Roblox. Las portadas son thumbnails oficiales de Roblox; no se usan imágenes generadas.

`backend/build-roblox.mjs` genera `/roblox/`, cinco fichas, canonical, Open Graph y VideoGame en español. `backend/build-portal.mjs` incorpora enlaces estáticos y `sitemap-roblox.xml` sin sustituir los sitemaps anteriores. `scripts/check-portal-seo.mjs` incluye Roblox en el auditor y grafo de enlaces.

El buscador, filtro de plataforma y carrusel reutilizan `catalog.js`. El banner de Home aparece entre el mosaico y NexoTV, rota cada ocho segundos, permite pausa y respeta foco, pestaña oculta y movimiento reducido. Las fichas exigen confirmación 16+ antes de mostrar el enlace de juego; Roblox realiza la validación definitiva de acceso.

La migración aditiva e idempotente `db/027-roblox.sql` añade configuración y eventos. Se aplicó con autorización a Neon main. La función arcadenexus versión 36 está publicada. El administrador reutiliza su formulario y permisos existentes para publicar, promocionar y ordenar juegos. Las rutas privadas son `/api/admin/roblox` y `/api/admin/roblox-metrics`; `/api/roblox/config` es pública. Los metadatos editoriales e identificadores se editan en el catálogo y requieren recompilar.

Las impresiones requieren consentimiento de analítica, al menos 50% visible durante un segundo y documento visible. Los eventos no incluyen cookies ni datos personales; un UUID efímero por carga deduplica juego/ubicación/evento/día. Un clic solo cuenta después de una impresión. El CTR se informa como porcentaje de clics sobre impresiones en 30 días. Son métricas de navegador, no una auditoría antifraude ni visitantes únicos. Los registros permanecen en la base; la ventana de reporte no elimina eventos antiguos.

`/api/roblox/` consulta estadísticas públicas con timeout y caché de cinco minutos. Solo acepta los universos del catálogo y verifica creador y Place ID. Las caídas muestran No disponible, sin inventar cifras.

## Validación

Pasaron 31 pruebas de integración y catálogo, cuatro pruebas Playwright (390 y 1366 px, filtros, edad, estadísticas, metadatos y banner), generación del portal, bundle de API y compilación Next.js. El auditor valida las seis páginas de Roblox pero el recorrido global se detiene en una ficha existente sin descripción: `/juegos/ajedrez-clasico/`. No se modificó esa ficha fuera del alcance.

En Windows la instalación del backend requiere evitar el enlace simbólico de su dependencia file:..; se prepararon dependencias temporalmente sin cambiar los manifests ni locks entregados. La compilación se ejecutó con `node backend/build-portal.mjs` y `node node_modules/next/dist/bin/next build`.

