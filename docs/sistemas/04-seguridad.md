# Revisión técnica y de seguridad — Next.js

## Alcance y evidencia

Revisión local de las rutas Next.js, el parser de la portada generada, la configuración Vercel, los rewrites locales y las dependencias raíz/backend. No se accedió a producción, Neon, credenciales ni servicios externos.

- `npm audit --audit-level=moderate`: cero vulnerabilidades en dependencias raíz.
- `npm --prefix backend audit --audit-level=moderate`: cero vulnerabilidades en dependencias del backend.
- Build de Vercel y suite E2E completados después de los cambios; 61 pruebas E2E aprobadas y una opcional omitida.
- Los headers existentes en Vercel (`nosniff`, `Referrer-Policy`, `X-Frame-Options` y `Permissions-Policy`) y las reglas de caché de identidad/service worker se conservaron.

## Hallazgos

No se encontraron vulnerabilidades críticas, altas o medias en los cambios revisados.

La portada Next incorpora `head` y cuerpo HTML generado usando `dangerouslySetInnerHTML`. La entrada procede del build local del portal; los scripts se limitan a rutas locales, módulos o recursos sin contenido inline. El generador existente escapa el contenido textual y valida los destinos de partners. Mantener ese origen confiable y esas validaciones es un requisito para futuras migraciones.

## Riesgos residuales y pendientes

- No hay una política CSP global. Añadirla exige inventariar scripts, estilos, juegos embebidos y proveedores; no se cambió porque podría bloquear funciones existentes.
- Las rutas de producción `/api/*` e `/identity/*` conservan sus destinos actuales y no se probaron contra servicios remotos.
- No se verificó si el pipeline de Amplify sigue activo.
- No se realizó un escaneo de secretos histórico ni auditoría integral de servicios de producción; esta revisión se limita a la migración Next e infraestructura local asociada.

## Addendum — catálogo Anime y medición de anuncios

### Alcance

Revisión local de `core-defense` (`a98e080`, `cecce5a`) y `nexodistrito-wiki` (`b58e111`): carga de proveedores de anuncios, consentimiento, iframe Adsterra, omisión por beneficio sin anuncios, Route Handlers públicos, validación de parámetros y encabezados de caché. No se consultaron proveedores publicitarios, bases de datos, credenciales ni producción.

### Resultado

No se encontraron vulnerabilidades críticas, altas o medias en los cambios revisados. La API Anime devuelve únicamente metadatos editoriales públicos; limita `limit` a 50, `q` a 100 caracteres, normaliza términos antes de buscar, no permite CORS y devuelve errores sin caché. El contenido y las URLs de portada se construyen desde slugs y un origen canónico, no desde valores del usuario. La edición Manga recibe 404.

Los anuncios requieren una decisión explícita del usuario, que se persiste en el navegador cuando es posible; se respeta Global Privacy Control. El beneficio sin anuncios se aplica cuando `/me` lo confirma y, si la comprobación de autenticación arroja un error, el flujo no carga proveedores. El iframe Adsterra conserva `sandbox="allow-scripts"` sin `allow-same-origin`; su clave se valida como hexadecimal y los mensajes se aceptan solo desde el `contentWindow` de ese iframe. Los diagnósticos se guardan en atributos/eventos DOM y no se envían a un tercero ni se convierten en impresiones o ingresos.

### Hallazgo de hardening — bajo

`app/site.ts` asigna la edición Anime a cualquier host que no sea exactamente `manga.nexodistrito.lat`. Esto incluye hosts de preview o desconocidos y permite leer el catálogo público desde ellos; no expone secretos ni datos privados y mantiene el mismo origen canónico en las respuestas. Si la política de despliegue exige que la API responda exclusivamente en dominios aprobados, conviene añadir una lista explícita de hosts antes de publicarla.

### Riesgos residuales

- Adsterra no expone en este adaptador una señal verificable de anuncio rellenado; `provider-script-loaded` significa solo que cargó el script, no que se mostró un anuncio. `data-ad-status` de AdSense permite distinguir `filled`/`unfilled`, pero tampoco acredita una impresión o ingreso.
- La integración Anime1V no está activada: no se verificó una instancia operativa, su payload ni los derechos sobre datos extraídos. La API permanece editorial y no hace solicitudes externas.
- Los casos Playwright usan respuestas simuladas; la prueba del iframe Playgama requiere `NEXUS_PARTNER_FIXTURE=1` y fue omitida para no contactar al proveedor.
- No se hizo un escaneo histórico de secretos ni se probó configuración, CSP, cookies o entrega real en producción. La instalación de dependencias reportó cero vulnerabilidades; no sustituye un escaneo de secretos o una auditoría de producción.
