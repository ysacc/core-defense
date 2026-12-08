# Arcade Nexus · QA del 8 de diciembre de 2026

## Cambios

- Retiramos la promoción de Humble Bundle de la portada, sus estilos y su configuración de compilación. En Neon, la búsqueda por dominio devolvió cero afiliaciones de Humble activas o históricas. Tampoco se encontró su variable de compilación en Vercel. No se ejecutaron migraciones ni se modificaron registros.
- El catálogo sirve portadas, destacados y categorías en el HTML inicial. La portada principal usa una variante responsiva y la instalación de la caché sin conexión se programa tras la carga. Los vínculos a fichas, controles del catálogo y juegos permanecen en sus rutas existentes.
- El CSS compartido unifica foco, estados deshabilitados y área táctil de acciones del portal. Se amplió Nexus Store y se añadió una alternativa para abrir juegos asociados en Playgama con el mismo enlace de atribución.
- Administración distingue vistas con consentimiento, partidas propias con cuenta, aperturas asociadas y reportes manuales de impresiones e ingresos. Un iframe cargado contabiliza una carga del marco, sin confirmar una partida monetizada.

## Rendimiento local

Medianas de tres cargas frías por combinación, en Chromium, con viewport de 390×844 y 1440×900, DPR 1, latencia de transporte emulada de 55 ms y descarga de 750.000 B/s. Se comparó el build de `b09b72e` con el build actualizado. La ventana termina cuatro segundos después de `load`. Los bytes son cuerpos servidos localmente, con precarga de PWA incluida y solicitudes de terceros bloqueadas. La comparación usa el catálogo propio, sin variables de producción ni compresión de CDN. Son mediciones de laboratorio.

| Ancho | LCP antes → después | CLS antes → después | Bytes antes → después | Solicitudes antes → después |
|---|---:|---:|---:|---:|
| 390 px | 504 → 364 ms | 0,594 → 0,000 | 4.114.882 → 4.056.227 | 172 → 173 |
| 1440 px | 572 → 424 ms | 0,070 → 0,0003 | 4.498.644 → 4.439.989 | 179 → 180 |

La solicitud adicional corresponde a la variante de portada mientras la caché sin conexión conserva la portada original.

## Pruebas

- `npm --prefix backend run build` y `npm --prefix backend run build:portal` completados.
- `npm --prefix backend test` pasó 11 archivos de pruebas, incluida integración con PGlite.
- Playwright ejecutó 61 pruebas del portal y juegos. La prueba que requiere el catálogo asociado sintético se omitió en ese build y pasó en la ejecución dedicada, incluido el primer toque, controles dentro del iframe, atribución y entrada/salida de pantalla completa.
- El build del piloto generó páginas con `noindex`, conservó los canonical de producción y generó la ficha de Playgama con el fixture. Las reglas de Amplify se validaron como JSON. El comportamiento del proxy de AWS requiere un despliegue real.

## Monetización y servicios externos

El endpoint público informa Adsterra activo. La comprobación de ambas URLs de sus scripts devolvió HTTP 403 desde este entorno. El estado HTTP no identifica por sí solo la causa. En Playgama se verificaron 38 fichas publicadas y se consultaron tres URL de entrega con atribución. Las tres devolvieron HTTP 403 desde este entorno. Las pruebas del reproductor usaron una respuesta simulada. Las impresiones y los ingresos requieren confirmación de cada proveedor.

La consulta de Neon encontró cero días con informes manuales, cero vistas registradas con consentimiento y 15 sesiones propias asociadas a cuentas en el momento del chequeo. No hubo intentos asociados registrados en los últimos 30 días. Estas consultas cubren los datos recolectados por el portal y no sustituyen el panel de Playgama ni prueban la ausencia de tráfico.

El piloto de Amplify está preparado localmente. Para verificar cuotas, TLS, autenticación de Neon por el nuevo origen, multiplayer y costos hace falta acceso a una cuenta AWS. Los detalles y bloqueos están en [amplify-pilot.md](amplify-pilot.md).
