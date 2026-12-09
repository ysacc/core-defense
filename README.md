# Arcade Nexus

Arcade Nexus reúne 16 videojuegos de navegador. Vercel sirve el portal, el Service Worker y los archivos de juego. Neon Functions ejecuta la API Fastify, Neon Auth emite las credenciales de sesión y Postgres guarda el catálogo, los perfiles y la economía. Puedes jugar sin una cuenta.

- [Portal de producción](https://core-defense-pied.vercel.app/)
- [Contrato HTTP y operación](backend/README.md)
- [Arquitectura y hoja de ruta del ecosistema](docs/ecosistema.md)
- [Monetización y requisitos de activación](docs/monetizacion.md)
- [Informe final de QA](docs/QA-final.md)
- [QA de la migración Next.js](docs/sistemas/03-qa.md)
- [Revisión de seguridad Next.js](docs/sistemas/04-seguridad.md)
- [Entrega local de Next.js](docs/sistemas/05-entrega.md)

## Desarrollo

```sh
npm ci
npm run dev
```

La portada se sirve con Next.js en `http://localhost:3001`. Las páginas de juegos y las rutas existentes siguen siendo archivos estáticos generados en `public/`; `npm run build` genera esos archivos y después compila Next.js para Vercel. En desarrollo, `/api/*` se reenvía a un backend local en el puerto `3000`; para usar la API, inicia `backend/server.mjs` con credenciales de una base de desarrollo en `backend/.env`. No uses credenciales de producción. Para ejecutar las pruebas de navegador contra Next.js:

```sh
npm ci
npm run build
cd backend
npx playwright install chromium
npm run test:e2e
```

Para validar la API y su bundle:

```sh
cd backend
npm test
npm run build
```

Usa Node.js 22 o posterior para desarrollo. Neon Functions ejecuta el bundle en Node.js 24. `npm run build` en la raíz genera `public/` y compila Next.js; `npm run build` dentro de `backend/` genera `backend/dist/index.mjs`. `npm run build:portal` dentro de `backend/` genera el sitio estático legado, los módulos del navegador, los archivos SEO y la caché versionada. También publica `backend/portal/nexo-common.js` en `/nexo-common.js`, recurso compartido de cuenta y privacidad que consumen los demás sitios del ecosistema. Puedes usar Chromium ya instalado con `CHROMIUM_PATH=/ruta/a/chromium npm run test:e2e`. Las pruebas de navegador arrancan un servidor estático local y sustituyen algunas respuestas con fixtures. Para comprobar una instalación publicada, usa `NEXUS_TEST_URL=https://tu-portal`.

| Variable | Ámbito | Uso |
| --- | --- | --- |
| `DATABASE_URL` | API local, servidor y migraciones | Credencial de conexión a Postgres. Guarda el valor fuera del repositorio. |
| `NEON_AUTH_URL` | API local | URL base pública de Neon Auth para validar el JWT. |
| `APP_ORIGIN` | API local o Neon Functions | Origen permitido para llamadas directas desde navegador. El portal usa el proxy de Vercel. |
| `PORT` | API local | Puerto de escucha. Predeterminado: 3000. |
| `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL` | Neon Functions | Valores que Neon inyecta de forma automática. |
| `PUBLIC_SITE_ORIGIN` | Compilación de Vercel | Origen HTTPS de canonicals, Open Graph, sitemap y robots. |
| `PUBLIC_ECOSYSTEM_HOME_URL`, `PUBLIC_ANIME_WIKI_URL`, `PUBLIC_NEWS_URL` | Compilación de Vercel | Destinos HTTPS opcionales para la navegación. Configura únicamente despliegues públicos verificados. |
| `PUBLIC_NEON_AUTH_URL` | Compilación local | URL pública opcional de Neon Auth para pruebas en localhost. En producción, el cliente usa las rutas del mismo dominio bajo `/identity`. |
| `TEST_HTTP`, `CHROMIUM_PATH`, `NEXUS_TEST_URL` | QA | HTTP real en integración, navegador local opcional y destino de verificación E2E. |

Para apuntar a un nuevo dominio, configura el origen de compilación, agrégalo a los orígenes de confianza de Neon Auth y revisa `APP_ORIGIN` y el destino de `/api/*` en `vercel.json`. Ejecuta las migraciones con `npm run migrate` antes de publicar una API que dependa de cambios de esquema. El servicio necesita los registros del catálogo en la base correspondiente. El portal mantiene un catálogo local de respaldo para jugar sin conexión.

La publicidad permanece desactivada. Consulta la lista de dependencias y verificaciones para el lanzamiento comercial en el informe.

### Modos para dos jugadores

Chess Pro permite jugar contra la IA, compartir el dispositivo o crear una sala privada en línea. Cada participante en línea inicia sesión con su propia cuenta. Quien crea la sala juega con blancas y comparte el enlace o el código. La otra persona abre el enlace y elige **Unirse**. Las salas vencen a las 24 horas y usan las mismas reglas del modo local, validadas en el servidor. La migración aditiva `db/010-chess-rooms.sql` debe aplicarse antes de publicar la función con las rutas de salas.

Tres en Raya permite jugar contra la IA o por turnos en el mismo dispositivo.

Ajedrez clásico, Tres en Raya y Cuatro en Línea también ofrecen salas privadas en línea. La cuenta y la invitación siguen el mismo flujo que Chess Pro. El código pertenece al juego donde se creó. Ajedrez clásico usa chess.js para validar las reglas tanto en el navegador como en el servidor. Aplica `db/011-multiplayer-games.sql` antes de desplegar la función multijugador para agregar los títulos al catálogo y asociar las salas a su juego. Las salas anteriores conservan la variante Chess Pro.

Al elegir **Dos jugadores en línea**, el vestíbulo muestra las salas públicas del juego con un lugar libre. Una sala pública espera hasta diez minutos a su rival. Para jugar por invitación, crea una sala privada y comparte el enlace `/r/<código>`. Las invitaciones anteriores por UUID siguen funcionando. Aplica `db/012-multiplayer-lobby.sql` antes de desplegar esta versión.

### Rankings y Click Sprint

Cada página de juego muestra hasta diez puntuaciones verificadas. En la página **Rankings**, accesible desde la navegación, se puede cambiar de juego y consultar hasta cincuenta puestos. Click Sprint mide los clics o toques de diez segundos y guarda el récord local. Los jugadores con cuenta pueden sincronizar su récord y enviarlo a revisión desde las herramientas del juego. Las puntuaciones se publican en el ranking cuando se verifican. Aplica `db/013-click-sprint.sql` antes de publicar el catálogo en producción.

### Nexus Store

La tienda en `/tienda/` usa créditos virtuales y reutiliza el historial de transacciones de Nexus Wallet. La adquisición se realiza una sola vez por artículo. Se equipan avatares, temas y skins desde **Mi colección**, y las preferencias se guardan en el perfil. El entrenamiento de Click Sprint y la pista de Sudoku son casuales. **Nexus sin anuncios** es permanente para la cuenta y solo se ofrece para compra si el piloto display está activo. Aplica `db/014-nexus-store.sql` antes de desplegar la función que lee las preferencias.

### Multijugador

La página `/multiplayer/` abre las salas de Chess Pro, Ajedrez clásico, Tres en Raya, Cuatro en Línea, Gomoku y Zombie Siege. El modo en línea requiere dos cuentas autenticadas. Las salas públicas aparecen mientras esperan rival y las privadas se comparten mediante un enlace corto.

Gomoku usa un tablero 13 × 13 y gana quien conecta cinco piedras. Usa el mismo sistema de turnos y control de versiones de las salas existentes. La migración aditiva `db/015-gomoku.sql` incorpora el juego al catálogo. Zombie Siege conserva el modo contra bots y añade partidas casuales de dos personas y Nova (bot). El anfitrión mantiene abierta la partida, inicia las oleadas y publica el estado; el servidor autentica a los participantes y acota los datos y acciones. El modo en línea no publica récords competitivos ni incluye el desafío de puntería.
