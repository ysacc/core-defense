# Backend de Arcade Nexus

La API pública de producción está en [Neon Functions](https://br-square-recipe-bbd2biyf-arcadenexus.compute.c-15.us-east-1.aws.neon.tech/health). El portal utiliza el prefijo `/api`. Las operaciones privadas esperan un JWT de Neon Auth en `Authorization: Bearer <token>`. La API crea el perfil al primer acceso válido y deriva el rol de la tabla `admin_users`. Para crear el primer administrador, esa persona inicia sesión y visita la cuenta. Un operador de base inserta su ID de perfil previamente verificado en `admin_users(profile_id)`. La API devuelve `401` por identidad ausente o inválida y `403` cuando una cuenta válida carece del rol requerido.

## Identidad compartida

Las rutas `/identity/*` son un proxy hacia Neon Auth, no un segundo sistema de autenticación. Las aplicaciones conservan sus rutas locales y reenvían al backend de Arcade Nexus. Operaciones permitidas:

| Método | Ruta |
| --- | --- |
| `GET` | `/identity/get-session`, `/identity/token` |
| `POST` | `/identity/sign-in/email`, `/identity/sign-up/email`, `/identity/sign-out` |
| `POST` | `/identity/email-otp/send-verification-otp`, `/identity/email-otp/verify-email`, `/identity/email-otp/reset-password` |

El proxy valida método, operación y origen; filtra cookies de Neon y no almacena sesión en el cliente. Las respuestas usan `Cache-Control: private, no-store`. En los seis orígenes canónicos comparte la cookie bajo `Domain=.nexodistrito.lat` y `Path=/identity`; las previews permitidas reciben cookies host-only. Las pruebas locales usan respuestas sintéticas: no demuestran que Neon Auth, los límites del proveedor o las cookies funcionen en producción. Verifica la lista de orígenes y la protección de previews antes de publicar.

Para el servidor local se requieren `DATABASE_URL`, `NEON_AUTH_URL` y `APP_ORIGIN`. Neon Functions usa `NEON_AUTH_BASE_URL` y `DATABASE_URL_UNPOOLED` (con fallback a `DATABASE_URL`); `APP_ORIGIN` define el origen de aplicación para el proxy. Configura variables solo en el entorno local o el administrador de secretos del despliegue.

| Operación | Rutas |
| --- | --- |
| Catálogo público | `GET /api/categories`, `GET /api/games`, `GET /api/games/:game` |
| Perfil propio | `GET /api/me`, `PATCH /api/me` con `{ "displayName": "Nombre" }` |
| Favoritos propios | `GET /api/me/favorites`, `PUT` y `DELETE /api/me/favorites/:game` |
| Progreso propio | `GET` y `PUT /api/me/progress/:game`. Guarda `{ "state": {}, "version": 0 }` para crear. Para actualizar, envía la última versión leída. Un conflicto responde `409`. |
| Puntuaciones | `POST /api/games/:game/scores` con `{ "score": 123 }`. `GET /api/me/scores` lista las puntuaciones propias. `GET /api/games/:game/scores` muestra los 50 mejores resultados verificados, uno por jugador. |
| Nexus Wallet | `GET /api/me/wallet`, `GET /api/me/wallet/transactions` |
| Tienda | `GET /api/shop`, `POST /api/shop/:item/purchase`, `GET /api/me/purchases` |
| Recompensas | `GET /api/rewards`, `POST /api/rewards/:rule/claim` con `{ "scoreId": "123" }` |
| Administración | `GET /api/admin/games`, `PUT /api/admin/games/:game`, `GET /api/admin/scores/pending`, `PUT /api/admin/scores/:score`, `PUT /api/admin/shop/:item`, `PUT /api/admin/rewards/:rule` |

Los cuerpos de administración para juegos, puntuaciones, tienda y recompensas aceptan, respectivamente, `{ title, description, category, url, published }`, `{ verified }`, `{ title, price, published }` y `{ game, credits, dailyLimit, enabled }`. Usa `null` en `game` para una regla aplicable a todos los juegos. Las monedas, puntuaciones e identificadores bigint se envían como cadenas cuando podrían superar la precisión de JavaScript. El estado de progreso es específico de cada juego.

Una puntuación enviada por el jugador queda pendiente hasta que un administrador la revise. La regla inicial otorga 25 NC por una puntuación propia verificada, con un máximo de tres por día UTC. El saldo y su movimiento se guardan en una única transacción. Los reintentos de una compra o del mismo canje devuelven el identificador de la transacción existente. La tienda comienza con una insignia de 25 NC. La moderación de puntuaciones es manual y el diseño conserva los movimientos históricos cuando cambia el estado de una puntuación. La publicidad y las recompensas vinculadas a anuncios quedaron desactivadas.

## Verificación

- Neon `main` recibió `db/003-backend.sql` en una transacción. La comprobación posterior encontró 15 juegos publicados con los mismos slugs y rutas, cero ubicaciones publicitarias activas y cero reglas de anuncios habilitadas.
- Pasaron tres pruebas unitarias de JWT y cuatro pruebas de integración que usan el motor PostgreSQL de PGlite. La suite de integración también pasó usando un servidor HTTP real en loopback con `TEST_HTTP=1`. Cubre aislamiento, roles, catálogo, favoritos, conflictos de progreso, moderación, límites de recompensa, reintentos concurrentes y compras sin saldo.
- Neon Functions publicó la versión 1. En HTTPS, salud, catálogo, clasificación, tienda y recompensas respondieron `200`. Perfil y administración sin token respondieron `401`. El JWKS público respondió `200`.
- Vercel publicó el portal y el proxy de la API. Las 15 páginas de juego, la cuenta y los módulos JavaScript de autenticación respondieron `200` en el dominio público. El catálogo devolvió 15 juegos y la administración respondió `401` sin sesión.
- Una rama temporal de Neon, con caducidad automática, permitió probar JWT reales. Pasaron registro, restauración, inicio y cierre de sesión, denegación `403` al jugador, acceso `200` del administrador, favoritos, aislamiento de progreso, clasificación, canjes y compras concurrentes, historial y conciliación del saldo a cero. La prueba desactivó el envío de correo en esa rama.
- La entrega y validación del OTP en producción queda pendiente de un buzón de prueba. El rol de administrador de producción queda pendiente de seleccionar un perfil real autorizado.
- Los 15 juegos mantienen sus manejadores de partida y guardado local. Los endpoints de puntuación y progreso están disponibles para los clientes que envíen esos datos. La página de cuenta muestra las puntuaciones registradas en el backend.

## Fase final

### Esquema

- `004-portal-experience.sql` incorpora sesiones, avatares, tipos de producto, canjes diarios, auditoría, errores y visitas con consentimiento. Reutiliza tablas anteriores cuando ya existen y deja las configuraciones publicitarias desactivadas.
- `005-casual-help.sql` añade la ayuda de Sudoku a la tienda por 30 NC. Resolver un tablero con pista no actualiza su récord personal.
- Los cambios se aplicaron de forma aditiva en `main`. Los registros previos de juegos y cartera se conservaron. El runner permite reaplicar el SQL idempotente con una bitácora y un bloqueo de migraciones.

### Rutas nuevas

| Uso | Rutas |
| --- | --- |
| Partidas | `POST /api/games/:game/sessions` con un UUID asignado por el cliente, `PUT /api/me/sessions/:id` y `GET /api/me/sessions` |
| Métricas públicas y personales | `GET /api/activity/popular`, `POST /api/activity/visit`, `POST /api/me/activity/conversion`, `GET /api/me/activity` |
| Misión y personalización | `GET /api/me/daily`, `POST /api/me/daily/claim`, `GET /api/me/wallet/totals`, `PUT /api/me/avatar` |
| Directorio público | `GET /api/partners` |
| Gestión | `PUT /api/admin/categories/:category`, `GET/POST /api/admin/providers`, `PUT /api/admin/providers/:id`, `GET /api/admin/players`, `PUT /api/admin/players/:id/role`, `GET /api/admin/shop`, `GET /api/admin/rewards` |
| Operación | `GET /api/admin/{statistics,audit,errors,fraud,ads,affiliates}`, `GET /api/admin/wallet/transactions`, `PUT /api/admin/ads/:slot`, `POST /api/admin/affiliates`, `PUT /api/admin/affiliates/:id` |

La sesión pertenece al perfil autenticado. Repetir el inicio con el mismo UUID y juego devuelve el mismo registro. El cierre conserva la primera hora registrada. La misión diaria concede 10 NC por UTC cuando existe una sesión cerrada de entre 10 segundos y 4 horas. La transacción de la cartera serializa reclamos concurrentes. El servidor calcula logros y experiencia a partir de sesiones registradas. Las puntuaciones del navegador siguen pendientes hasta revisión.

Las mutaciones administrativas registran actor, acción y objetivo en la misma transacción. Las rutas de administración validan el rol en el servidor. Los errores de aplicación guardan nombres de rutas y códigos acotados. Las alertas de fraude indican grupos de puntuaciones pendientes y requieren revisión humana.

El panel de anuncios permite preparar metadatos de una ubicación. El adaptador exige proveedor habilitado, ubicación configurada y consentimiento. Los callbacks del navegador jamás validan créditos. La activación futura requiere una integración comercial compatible, consentimiento válido y una verificación autenticada del proveedor para conceder recompensas.

### Continuación

- `006-score-rate-index.sql` añade un índice aditivo para consultar envíos recientes por perfil. Se admiten hasta ocho puntuaciones por minuto y por perfil. El servidor serializa solicitudes concurrentes y responde `429` con `Retry-After` cuando corresponde. La aprobación de una puntuación sigue siendo manual.
- `GET /api/admin/retention` devuelve cohortes por fecha UTC del primer inicio registrado de un perfil. D1 y D7 cuentan un nuevo inicio exactamente uno o siete días después. Se incluyen cohortes de los últimos 30 días que ya completaron el día de observación.
- En 2048 se conserva el tablero y su puntuación localmente. La API de progreso existente los sincroniza bajo `state.board2048`. El jugador elige qué tablero conservar cuando el local y el remoto son diferentes. Las escrituras conservan la comprobación de versión.

### Banner Adsterra del catálogo

El adaptador está desactivado por defecto. Configura los identificadores de unidad en el entorno del backend mediante `ADSTERRA_BANNER_300X250` y, opcionalmente, `ADSTERRA_BANNER_468X60`. Ambos deben corresponder al sitio aprobado y al formato indicado. Mantén `ADSTERRA_DISPLAY_ENABLED` en `false` hasta verificar el dominio de entrega con soporte de Adsterra y probar la compatibilidad del script con el iframe aislado.

Tras desplegar el backend y el portal, la activación requiere `ADSTERRA_DISPLAY_ENABLED=true` y la ubicación `home-feed` habilitada en **Administración → Publicidad**, con proveedor `adsterra` e identificador externo `banner`. Se sirve un banner por carga del catálogo, de 468×60 si está configurado y cabe, o de 300×250 si cabe. Deshabilitar la ubicación o el proveedor detiene las nuevas cargas. La misma ubicación admite AdSense con su configuración existente.

El catálogo exige una preferencia explícita para Adsterra, respeta el beneficio sin anuncios y respeta Global Privacy Control. Si hay una plataforma TCF, la unidad solo se solicita cuando la señal confirma que el RGPD no aplica. Sin plataforma TCF, se exige la aceptación informada de Adsterra en Privacidad. Las pruebas locales usan claves de prueba y no contactan al proveedor. Los identificadores son públicos para el navegador únicamente cuando se publica la ubicación.

### Cargas diarias de NexoDistrito

La portada raíz incrementa un contador diario en hora de Lima mediante `POST /api/activity/district-view`. La petición no lleva cookies ni identificadores y la tabla solo guarda fecha y total. El informe autenticado en **Administración → NexoDistrito · cargas diarias** muestra hasta 30 días. Las cifras corresponden a cargas registradas, incluidas recargas. Las solicitudes de navegadores deben proceder del mismo origen de la portada.

### Aportes voluntarios

`https://nexodistrito.lat/apoya/` enlaza al perfil público oficial de Ko-fi. Para habilitar la opción de Yape, agrega el QR oficial de cobro como `art/yape-cobro.png` y vuelve a compilar. Si falta ese archivo, la opción de Yape queda oculta. Los aportes se completan en cada plataforma y no se vinculan a una cuenta de Arcade Nexus.

## Enlaces ShrinkMe

La sección **Administración → Publicidad e integraciones → ShrinkMe** permite escoger recursos originales o importar una URL HTTPS propia o de terceros. Para enlaces de terceros, confirma que tienes autorización para monetizarlos. Los enlaces se guardan por destino y pueden copiarse desde el panel. La generación no modifica los enlaces públicos.

Aplica `db/021-shrinkme-links.sql` y `db/022-shrinkme-resources.sql` antes de desplegar. Guarda `SHRINKME_API_TOKEN` como secreto de la función Neon `arcadenexus`. El token se obtiene en **Tools → Developer API** de ShrinkMe y se usa únicamente desde el backend. [Documentación de ShrinkMe](https://shrinkme.io/developers)
