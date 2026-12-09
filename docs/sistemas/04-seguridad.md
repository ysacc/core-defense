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
