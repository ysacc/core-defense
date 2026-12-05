# Informe de QA · Fase final de Arcade Nexus

## Alcance entregado

El catálogo de producción conserva los 15 juegos. El portal incorpora identidad visual propia, miniaturas WebP originales, navegación adaptable, búsqueda tolerante a acentos y por palabras, categorías, favoritos, historial, catálogo reciente, popularidad basada en sesiones registradas, recomendaciones por categoría, temas y estados de conexión y carga.

Los 15 juegos reciben guía, identidad cromática, controles de pantalla completa cuando el navegador los admite, sonido original opcional y acceso a clasificaciones. Se añadieron dificultad en Snake y Buscaminas, pausa en Snake y Space Survivor, deslizamiento en 2048 y modo 2D cuando WebGL no está disponible para Overdrive y Zombie Siege. Los motores originales conservan sus reglas. Hay guardado multidispositivo de récords en motores compatibles y del estado de Idle Business, con versiones para detectar escrituras concurrentes. Los juegos sin estado exportable conservan el progreso definido por el motor.

La cuenta reúne perfil, avatares, favoritos sincronizados, sesiones, logros, XP, niveles, verificación por correo y recuperación de contraseña. La economía ofrece historial, totales, inventario, una misión diaria de sesión, artículos cosméticos y una pista casual de Sudoku que invalida el récord de ese tablero. El desafío de cálculo existente sigue disponible para invitados.

El dashboard cuenta con rutas independientes para edición de catálogo, categorías, proveedores, roles, puntuaciones, recompensas, tienda, transacciones, anuncios, afiliados, errores, señales de fraude y auditoría. Las métricas cuentan sesiones de jugadores con cuenta y conversiones de navegadores que consintieron la medición. La retención operativa se expresa como perfiles que volvieron en más de un día en una ventana de 30 días.

## Archivos y migraciones

| Área | Archivos principales |
| --- | --- |
| Catálogo y visuales | `index.html`, `catalog.js`, `catalog-data.mjs`, `nexus.css`, `art/` |
| Juegos | `game-shell.mjs`, `game-arcade.mjs`, `classic.js`, `arena3d.js`, `game.js`, `zombie-siege/`, `chess-pro/`, `overdrive.html`, páginas de Snake, Buscaminas, Sudoku y Space Survivor |
| Cuenta y administración | `cuenta/index.html`, `admin/index.html`, `backend/portal/`, `backend/app.mjs`, `backend/experience.mjs` |
| SEO, privacidad y PWA | `backend/build-portal.mjs`, `vercel.json`, `ad-manager.mjs`, `privacy.mjs`, `privacidad/index.html`, `manifest.webmanifest`, `sw.js`, `pwa.mjs`, `offline.html` |
| QA y dependencias | `backend/test/`, `backend/e2e/`, `backend/playwright.config.mjs`, `backend/package*.json` |

Se ejecutaron las migraciones aditivas `004-portal-experience.sql` y `005-casual-help.sql` en Neon `main`. Antes del cambio había 15 juegos publicados y cero anuncios activos. La API se publicó como versión 2 de Neon Functions.

## Pruebas ejecutadas

| Prueba | Resultado y cobertura |
| --- | --- |
| Node.js y PGlite | 12 casos. Validación JWT, firmas y expiración, restricciones del adaptador de anuncios, catálogo, propiedad, versiones, permisos, auditoría, canjes y compras concurrentes. La suite también pasó abriendo un servidor HTTP local. |
| Playwright | 23 casos aprobados. Se ejercitaron los 15 juegos, el catálogo, navegación con teclado, tema, historial, favoritos de invitado, vistas de 390/768/1440 px, páginas privadas, SEO y caché offline. Los casos de pista casual y dificultad verifican una interacción concreta. |
| Neon real en rama temporal | Registro, inicio y restauración de sesión con JWT reales, respuesta 403 para jugador, rol administrativo en la rama aislada, propiedad de sesiones, canje concurrente único de 10 NC, XP, conversión y auditoría. El envío de correo se desactivó únicamente en la rama temporal, con expiración automática. |
| Auditoría de dependencias | `npm audit` reportó 0 avisos en el árbol instalado. La revisión incluyó permisos del servidor, URL de afiliados, duplicados, restricciones de caché y protección de datos. |
| Rendimiento | Una medición de laboratorio en Chromium local antes del arte final registró LCP de 324 ms y CLS de 0,016. Hace falta medición de campo de LCP, CLS e INP. |
| Build | Se generaron el bundle de Neon y el portal estático. El Sitemap generado incluye las 15 páginas de juego. |

Playwright comprueba arranque y jugabilidad básica de cada motor. Una prueba de sesión completa por todas las ramas de victoria, derrota, dispositivos y tamaños de pantalla queda fuera de estos resultados.

## Fallos corregidos

- Un panel con atributo `hidden` seguía adquiriendo `display:grid`. La regla del panel respeta el estado oculto.
- Los motores 3D dependían de un CDN y fallaban en navegadores sin WebGL. Three.js se distribuye localmente y los motores tienen renderizado 2D alternativo.
- El precaché local pedía una ruta limpia inexistente de Overdrive. Se genera desde archivos públicos existentes y admite la ruta limpia mediante alias.
- Snake empezaba a avanzar antes de la primera acción. Ahora espera una dirección y dispone de pausa.
- Se reemplazó la herramienta local de administración por operaciones autenticadas y auditadas. El registro de créditos se hace exclusivamente en el servidor.

## Avance y lanzamiento comercial

**79 % de alcance estimado.** Los 12 bloques pesan igual. Auditoría, rediseño y despliegue reciben 1 punto cada uno. Juegos, cuenta, economía, administración, analítica, SEO, PWA y QA reciben 0,75 cada uno por las verificaciones o mejoras todavía pendientes. Monetización recibe 0,5 por el adaptador preparado y la ausencia deliberada de un proveedor comercial. Total de 9,5 sobre 12.

Pendientes imprescindibles:

1. Seleccionar un perfil administrador de producción y verificar con un buzón de prueba la recepción del OTP, el alta y la recuperación de contraseña. Usar un remitente y un dominio autorizados cuando corresponda.
2. Comprobar instalación y actualizaciones PWA en dispositivos iOS y Android y medir Core Web Vitals de campo. Ampliar pruebas de accesibilidad asistida y partidas completas, incluida WebGL con GPU.
3. Ampliar a todos los juegos el guardado completo de partidas, la moderación con evidencia de juego y las transiciones de desafío y fin de partida. Revisar límites de tráfico antes de exponer la plataforma a una campaña pública.
4. Obtener dominio y alojamiento compatibles con uso comercial y aprobar las cuentas publicitarias. Registrar el dominio en Neon Auth y Vercel. Conectar un proveedor que soporte la ubicación y entrega de pruebas verificables, configurar consentimiento y validar el callback y los límites en entorno aislado antes de activar publicidad.
5. Añadir cohortes de retención si se requieren métricas D1/D7. La medición actual de conversiones excluye a quien no concedió consentimiento y no representa el total de visitas.

## Continuación de la fase

Se añadió el guardado completo del tablero de 2048 y la protección frente a reemplazos implícitos entre dispositivos. Playwright comprobó una derrota completa de 2048, la restauración después de recargar, el reinicio y una victoria completa de Memoria. La suite de backend pasó 14 pruebas, incluidas la concurrencia del límite de puntuaciones y las cohortes D1/D7. Se aplicó en Neon la migración aditiva `006-score-rate-index.sql`.

Los límites de puntuaciones actúan por cuenta. Sigue pendiente la protección general contra abuso de tráfico público. La validación con correo real, el primer administrador de producción, los dispositivos móviles físicos y las métricas de campo también siguen pendientes.
