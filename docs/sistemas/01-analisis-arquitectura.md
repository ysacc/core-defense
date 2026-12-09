# Diagnóstico y arquitectura preliminar: operación de NexoDistrito

## Estado de la etapa

- **Etapa 1/5 — Diagnóstico, alcance y arquitectura: completada.**
- **Etapa 2/5 — Implementación local: aprobada y en curso.**
- El diagnóstico inicial no modificó código, datos, infraestructura, variables
  de entorno ni configuración de proveedores. Los cambios de etapa 2 descritos
  abajo son locales, están sin commit y no incluyen migraciones ni despliegues.
- El brief «Pasted text #1» define el alcance funcional. Este documento registra
  la evidencia inicial y actualizaciones verificables de implementación.
- Notion requiere iniciar sesión; su contenido no pudo contrastarse. El informe
  se basa en el brief, los repositorios y las comprobaciones HTTP descritas abajo.

## Resumen ejecutivo

1. Las seis rutas de `/identity/get-session` respondieron en producción, pero la
   prueba fue anónima y no demuestra que Neon Auth comparta una sesión real. Se
   corrigió localmente el montaje estático de «Mi cuenta» en Juegos; la cabecera
   ahora consulta la sesión y presenta acceso/menú de cuenta. Playwright lo cubre
   con servicios sintéticos; el SSO real sigue pendiente.
2. `/admin/` ya usa el guard del backend, pero carece de controles solicitados:
   auditoría anterior/nueva, protección del último administrador, estados de
   publicación, filtros generales y señales operativas de integraciones.
3. Producción todavía sirve el desafío de cálculo mental. La sesión de juego
   actual registra inicio y cierre enviados por el cliente, y no acredita tiempo
   activo ni progreso confiable de un juego.
4. El endpoint de configuración publicitaria informa `adsterra` en `home-feed`
   con dos unidades configuradas. No se contactó al proveedor: no hay evidencia
   de respuesta con inventario, impresión visible ni ingreso.
5. El juego asociado queda dentro de Arcade Nexus y tiene atribución. El código
   confirma el motivo del defecto de escritorio: una columna de 165–225 px,
   título multilínea y controles de cuenta/privacidad inyectados en la cabecera
   del reproductor.
6. La radio se monta en la página del catálogo. La navegación a otro documento
   la destruye; guardar volumen o pausa no conserva el elemento `<audio>`.

## Fuentes y estado de repositorios

| Repositorio | Dominio/producto | Rama / HEAD observado | Estado local |
| --- | --- | --- | --- |
| `ysacc/core-defense` | `games.nexodistrito.lat`, Arcade Nexus, Fastify y Neon | `main` / `85ed780` | Cambios locales de cuenta, consentimiento, anuncios, reproductor y pruebas; `AGENTS.md` sin seguimiento preservado. |
| `ysacc/nexodistrito-home` | `nexodistrito.lat` | `main` / `013a290` | Referencia local del asset común actualizada. |
| `ysacc/nexodistrito-wiki` | Anime y Manga por host | `main` / `70ef204` | Referencia local del asset común actualizada. |
| `ysacc/nexodistrito-news` | `news.nexodistrito.lat` | `main` / `452e144` | Referencia local del asset común actualizada. |
| `ysacc/wikigames` | `wikigames.nexodistrito.lat` | `main` / `31c6b2b` | Referencia local del asset común actualizada. |

Los remotos corresponden a `ysacc/core-defense`,
`ysacc/nexodistrito-home`, `ysacc/nexodistrito-wiki`,
`ysacc/nexodistrito-news` y `ysacc/wikigames`. No se inspeccionaron ni
imprimieron valores de credenciales.

El README de Home describe una portada estática propia publicada en Vercel, y el
dominio responde. No hay metadatos locales `.vercel` para confirmar la
asociación del proyecto ni se accedió al dashboard; la conexión de Vercel con
los repositorios privados y el proyecto exacto de Home siguen pendientes de
verificación.

## Evidencia de producción

Comprobaciones de solo lectura. No se inició sesión, no se cargaron reproductores
de terceros y no se realizaron escrituras.

| Prueba | Resultado | Qué demuestra y qué no |
| --- | --- | --- |
| `GET /identity/get-session` en Home, Games, Anime, Manga, Noticias y WikiGames | HTTP 200 en los seis hosts | El endpoint está encaminado en cada host. La solicitud no tenía una sesión autenticada; no demuestra SSO real. |
| `GET /api/admin/statistics` y `/api/admin/monetization` sin token | HTTP 401 | Las lecturas administrativas observadas rechazan al visitante. No cubre cada ruta ni el rol de jugador por separado. |
| `GET /api/ads/display` | `home-feed`, proveedor `adsterra`, dos unidades | Hay configuración entregada por el backend. Este endpoint no llama a Adsterra ni prueba impresión, fill, visibilidad o ingresos. |
| `GET /colaboradores/` | HTTP 200, 114 fichas; incluye `+1 Speed: Escape Prison` y Playgama | El catálogo publicado difiere del `partners.json` local, que está vacío. No se abrió el iframe ni se generó una partida. |
| HTML de `/colaboradores/1-speed-escape-prison/` | HTTP 200, página de reproductor y script común | La página contiene el marco de juego y el montaje de cuenta; la petición HTTP no ejecutó el juego. |
| `GET /desafio/` | HTTP 200; «Desafío diario» de cálculo mental | La versión visible sigue siendo la de diez operaciones; no existe el tablero solicitado de tres misiones. |

`desafio/index.html` tuvo su último cambio de fuente en `4c9a162`; la última
modificación observada de `backend/experience.mjs` es `487b620`. Esto identifica
el historial del código local, no el SHA del despliegue de Vercel: la referencia
del deployment no está disponible en este entorno.

La página de Notion solicitada pide autenticación. No se intentó acceder con
credenciales ni se obtuvo su contenido. Una exportación o enlace de lectura
pública permitiría comparar la arquitectura documentada.

## Hallazgos por frente

### 1. Sesión compartida

- [backend/identity-proxy.mjs](../../backend/identity-proxy.mjs) limita las
  operaciones de identidad, filtra las cookies Neon, añade
  `Domain=.nexodistrito.lat` y `Path=/identity` en producción, y responde
  `private, no-store`. [backend/portal/account.mjs](../../backend/portal/account.mjs)
  valida `returnTo` contra los seis orígenes productivos y no acepta
  credenciales en la URL de destino.
- [backend/portal/nexo-common.js](../../backend/portal/nexo-common.js) consulta
  `/identity/get-session`, muestra estados de comprobación, visitante, sesión
  activa y error recuperable, y ofrece cierre desde el menú de cuenta. No guarda
  tokens en `localStorage`.
- Se retiró el enlace estático que bloqueaba `accountMount()` en
  [index.html](../../index.html). El montaje dinámico y el menú se verificaron
  localmente, pero la identidad de prueba de Playwright es sintética.
- No había una cuenta de prueba disponible en esta ejecución. No se probó
  inicio de sesión, propagación de cookie, expiración ni cierre entre dominios.
  La causa de cualquier fallo de cookie entre dominios sigue sin confirmarse.

**Implementación local:** se corrigió el montaje, se añadió el menú común y se
actualizaron las referencias del asset a `v=4` en los cinco consumidores
estáticos/Next. Playwright simula Home → Juegos → Anime, cierre desde Anime y
propagación al resto de hosts, sin credenciales ni `localStorage` de sesión.
**Pendiente:** repetir con una cuenta Neon de ensayo y comprobar la cookie y el
asset publicado; no se añadieron mecanismos de sesión alternativos.

### 2. Panel administrativo

- [backend/app.mjs](../../backend/app.mjs) autentica con Bearer y exige una fila
  en `admin_users`; un visitante recibe 401 y un perfil sin rol administrativo,
  403. La ruta de cambio de roles impide cambiar el propio rol, serializa las
  modificaciones y revalida el rol del actor dentro de la transacción. Esa
  combinación mantiene un administrador durante cambios concurrentes; se añadió
  una prueba de regresión concurrente en etapa 2.
- `admin_audit` solo registra `actor`, `action`, `target` y `created_at`.
  [backend/app.mjs](../../backend/app.mjs) y
  [backend/experience.mjs](../../backend/experience.mjs) no conservan valores
  anteriores/nuevos.
- [admin/index.html](../../admin/index.html) y
  [backend/portal/admin.mjs](../../backend/portal/admin.mjs) presentan secciones
  de estadísticas, catálogo, publicidad, Wallet y auditoría, pero no la
  estructura de seis áreas requerida ni búsqueda/paginación/filtros consistentes.
- `games` tiene un booleano `published`; no hay estados de mantenimiento,
  oculto o pendiente de publicación. La lista asociada en producción se genera
  con entradas distintas del `partners.json` del checkout. No se inspeccionaron
  valores de `PUBLIC_PARTNER_GAMES` ni otras variables.
- Los reportes de ingresos son introducidos manualmente. El panel debe
  distinguir su fuente/periodo de señales de carga de iframe o visitas; no
  presentarlos como ingresos verificados.

**Propuesta:** mantener el guard de servidor por ruta, impedir quitar el último
administrador con una transacción serializada, y ampliar la auditoría con JSONB
de antes/después que excluya secretos. Añadir estados de ciclo de vida mediante
cambios aditivos. Oculto: fuera de catálogo, búsqueda, recomendaciones y
sitemap, y URL pública no disponible; mantenimiento: conservar URL con aviso y
bloquear partidas nuevas; pendiente de publicación: no declarar el cambio
publicado hasta validar build, sitemap y PWA. No exponer controles para pausar
autenticación, Wallet ni APIs internas.

### 3. Desafíos y Nexus Wallet

- [desafio/index.html](../../desafio/index.html) y
  [desafio/play.mjs](../../desafio/play.mjs) implementan diez respuestas de
  cálculo mental. El día cambia a medianoche UTC.
- [backend/experience.mjs](../../backend/experience.mjs) valida el desafío en
  el servidor, serializa operaciones de Wallet y acredita 10 NC. `daily_credit_claims`
  tiene una clave única por perfil y día; la acreditación existente es
  idempotente y se comparte con la recompensa diaria por sesión.
- `game_sessions` guarda inicio/fin de servidor, pero el cliente solicita
  ambos eventos. La duración de una sesión no demuestra minutos activos,
  ausencia de inactividad o visibilidad de pestaña.
- El servidor calcula los resultados de partidas de tablero a partir de
  movimientos validados. En cambio, Zombie Siege acepta un snapshot estructurado
  enviado por el anfitrión; validar su forma no verifica oleadas ganadas. No se
  debe pagar por una oleada declarada por ese cliente.

**Propuesta:** mantener UTC para no cambiar la jornada del reto actual. Crear
misiones diarias estables durante esa jornada, progreso derivado solo de eventos
autoritativos y una clave única `(perfil, misión, día)` dentro de la misma
transacción que la entrada de Wallet. Mantener las filas y rutas antiguas para
compatibilidad; no entregar una segunda recompensa por el desafío anterior.
Evaluar un límite de emisión total diario antes de fijar valores, usando los
precios actuales de Nexus Store como base. No incluir tiempo activo hasta contar
con heartbeats de servidor que excluyan pausas, inactividad, pestañas ocultas y
sesiones simultáneas. Visitas, aperturas de iframe e interacciones publicitarias
no serán eventos de recompensa.

### 4. Publicidad y medición

- [backend/monetization.mjs](../../backend/monetization.mjs) solo ofrece
  `home-feed`; el endpoint público devuelve la configuración. En el entorno
  consultado, el proveedor es Adsterra.
- [ad-display.mjs](../../ad-display.mjs) registra estados de configuración,
  consentimiento, carga y errores. En el iframe de Adsterra, `onload` solo
  confirma que cargó el script; el código declara explícitamente
  `fill-not-confirmed`. No se observó evidencia de anuncio visible.
- El consentimiento común de
  [backend/portal/nexo-common.js](../../backend/portal/nexo-common.js) distingue
  analítica y publicidad. `ad-display.mjs` se actualizó localmente para leer esa
  preferencia, reaccionar a revocación y dejar de mantener un consentimiento
  paralelo en `localStorage`. Las elecciones previas explícitas de Juegos se
  migran a la cookie compartida; la integración sigue cerrada si no hay elección.
- En los repositorios se encontró `GTM-T5SSLH97`, que es el contenedor. No se
  encontró un ID de medición GA4 `G-...`; la configuración de etiquetas en GTM
  no se pudo inspeccionar. No se debe afirmar que GA4 está operativo hasta
  verificarlo.

**Verificación local:** Playwright simula aceptación, rechazo, revocación,
beneficio sin anuncios, error del proveedor y respuesta sin inventario. No hubo
solicitudes publicitarias reales. El panel mostrará por separado
configuración, solicitud, respuesta/fill, visibilidad comprobable y reporte del
proveedor. Una apertura o script cargado no será una impresión. Para una prueba
real haría falta una autorización separada y un contexto que no contabilice
impresiones artificiales. No cargar el proveedor durante QA local.

### 5. Radio y navegación persistente

- [index.html](../../index.html) tiene el elemento `<audio>` en la portada del
  catálogo. [sidebar-radio.mjs](../../sidebar-radio.mjs) inicia el stream al
  pulsar «Escuchar», pero la página incluye «Abrir radio» hacia LISTEN.moe.
- La navegación normal entre los documentos HTML y páginas Next destruye el
  audio. `localStorage` puede recordar preferencias, no conservar el mismo
  reproductor activo.

**Propuesta:** alojar el reproductor en un layout persistente de Next.js y
cargar las páginas HTML/juegos existentes en una vista cliente del mismo
shell, preservando rutas públicas y sin reescribir los motores. Interceptar
navegación interna y mantener montado un único `<audio>`; las páginas de juego
pueden seguir ejecutándose del lado cliente en su contenido aislado. Hacer un
prototipo antes de extenderlo: comprobar permisos de iframe, fullscreen,
teclado, PWA, SEO y enlaces internos. Recarga manual, cierre de pestaña y cambio
de dominio no se consideran navegación persistente.

### 6. Reproductor asociado e iconografía

- [colaboradores/style.css](../../colaboradores/style.css) asigna al toolbar
  `clamp(165px,15vw,225px)`. En orientación de paisaje también lo reduce a
  `16vw`. Títulos largos se ajustan en la columna y los controles se apilan.
- [backend/build-portal.mjs](../../backend/build-portal.mjs) genera el toolbar
  como `<header>` y agrega `nexo-common.js` a las páginas estáticas. El script
  común monta cuenta en la primera cabecera y añade ahí preferencias cuando no
  encuentra un pie. Esto coloca controles del sitio dentro de la cabecera del
  juego.
- [colaboradores/play.mjs](../../colaboradores/play.mjs) abre el juego dentro
  de un iframe y registra request/carga/salida solo con cuenta y consentimiento
  de analítica; no confirma una partida atribuida por Playgama.
- El catálogo de producción contiene el juego asociado, pero no se abrió para
  no iniciar el iframe del proveedor durante el diagnóstico.

**Implementación local:** se separó la cabecera del sitio de los controles del
reproductor y se amplió la zona de juego. Playwright verifica iframe sintético,
atribución, pantalla completa y anchos móvil/escritorio; no verifica actividad
del proveedor. **Pendiente:** inspección visual real de producción.

**Propuesta:** mantener la cabecera separada y dar
prioridad al área del juego; colocar título y controles en una barra compacta
con ajuste/truncado accesible; preservar atribución y pantalla completa. Corregir
el punto de montaje compartido para que cuenta y privacidad nunca se inserten
en el toolbar. Unificar iconos lineales y etiquetas accesibles por aplicación,
sin cambiar logotipos ni introducir un monorepo.

## Secuencia de implementación propuesta

1. **Cuenta y presentación:** corregir el enlace estático de Games, el menú
   compartido y el toolbar asociado; verificar con una cuenta de prueba y un
   fixture local del juego. No abrir el iframe real en producción.
2. **Publicidad/medición:** consolidar consentimiento y producir una tabla de
   evidencia simulada; identificar el GA4 real en GTM antes de habilitar eventos.
3. **Misión → Wallet:** seleccionar eventos de juego que el servidor pueda
   verificar; mantener UTC, compatibilidad e idempotencia; probar compra y
   equipamiento. No desplegar recompensas para eventos confiados al cliente.
4. **Administración:** implementar seis áreas, filtros/paginación, estados de
   publicación, auditoría anterior/nueva y protección del último administrador.
5. **Radio:** prototipo de shell persistente, después expandirlo a navegación de
   catálogo, juego, rankings y tienda conservando URLs.
6. **Iconos:** normalizar iconografía y comprobar la experiencia de los seis
   sitios sin alterar sus marcas.

Cada grupo se implementará y probará localmente; los cambios quedarán separados
por funcionalidad. Las migraciones serán aditivas y no destructivas. El entorno
local debe usar datos sintéticos, no Neon de producción. No se cambiarán DNS,
visibilidad, repositorios, credenciales ni datos de producción.

## Criterios de aceptación y pruebas previstas

- **Sesión:** Playwright con cuenta de prueba, inicio desde Home, tránsito por
  Games y Anime sin volver a autenticar, retorno a la ficha original, cierre
  desde Anime, reconocimiento del cierre en los demás dominios, sesión caducada
  y rechazo de retorno externo. Cookies opcionales rechazadas.
- **Administración:** 401 anónimo, 403 jugador, acceso del administrador,
  protección del último admin, auditoría con valores antes/después sin secretos,
  filtros/paginación, y prueba directa de API para cada escritura y lectura.
- **Ciclo de juegos:** estados publicado/oculto/mantenimiento/pendiente; rutas
  directas, catálogo, búsqueda, recomendaciones, sitemap, PWA y partidas nuevas.
- **Misiones:** tres misiones estables para una jornada UTC, rotación al día
  siguiente, evento autoritativo desde un juego, doble reclamo concurrente,
  movimiento en historial y flujo Wallet → compra → equipar. La prueba no
  contabilizará visitas, clics ni aperturas.
- **Ads/medición:** aceptación, rechazo y revocación simulados; no pedir al
  proveedor ni generar impresiones durante QA; distinguir error, respuesta
  vacía, script cargado, fill e ingreso reportado. Probar `page_view` sin
  duplicación cuando se confirme el ID de GA4.
- **Radio:** mismo elemento de audio y una sola solicitud de stream al navegar
  catálogo → juego → rankings → catálogo; volumen, pausa y fullscreen;
  controles por teclado y táctiles; móvil sin cubrir el juego.
- **Diseño:** capturas y Playwright a 1280×720, 1440×900 y 390 px con fixture
  sintético de juego asociado y un juego propio; teclado, fullscreen, atribución
  y ausencia de desbordamiento.
- **Regresión:** builds/pruebas de cada repositorio modificado, Neon Auth,
  proxies `/identity/` y `/api/`, Wallet, compras, partidas, rankings, PWA,
  URLs y atribución existentes.

La parte de sesión, consentimiento, anuncios simulados y reproductor asociado
descrita abajo sí tiene pruebas locales. Los casos de cuenta real, GA4
configurado, entrega del proveedor, misiones nuevas, administración, radio y
revisión visual en despliegues no se han ejecutado o implementado todavía.

## Remediación del dictamen de integración — revisión local

- **Cuenta compartida:** el script común consulta sesión en las cabeceras; se
  retiró el enlace estático que bloqueaba Games. Playwright simula inicio desde
  Home, visita de los seis hosts, cierre desde Anime y propagación del cierre,
  a 390 y 1440 px. No se usaron cuentas reales.
- **Consentimiento/medición:** las preferencias antiguas locales de Juegos ya no
  se migran a consentimiento compartido; se borran y se solicita una elección
  nueva para evitar ampliar el permiso. Las pestañas visibles vuelven a leer la
  cookie compartida cada segundo y actualizan anuncios y otros consumidores al
  cambiar la elección. La etiqueta explica que los opcionales también habilitan
  proveedores publicitarios y juegos de terceros. GTM sigue condicionado a
  analítica; `GTM-T5SSLH97` es el contenedor, no se identificó un ID GA4.
- **Publicidad:** el callback de AdSense comprueba que la carga siga autorizada;
  al revocar se desconecta el observador y se retira el loader. Prueba sintética
  fuerza el callback tardío después de la revocación y verifica que no se
  solicita el espacio publicitario.
- **Reproductor asociado:** Playgama no monta iframe hasta que `advertising`
  está habilitado. El panel informa por qué el juego está bloqueado y permite
  abrir las preferencias. La prueba sintética verifica ausencia de iframe antes
  de aceptar, atribución, toque, fullscreen y anchos de 390, 1280 y 1440 px.
- **Retorno de cuenta:** se conserva path, query y fragmento al crear el retorno;
  el validador de destino permitido se mantiene sin cambios.
- **Versionado:** Core, Home, Anime/Manga, Noticias y WikiGames apuntan localmente
  a `nexo-common.js?v=5`. Esto solicita una URL nueva para evitar reutilizar el
  recurso cacheado que el dictamen observó en producción. La URL pública v5 no
  se puede verificar hasta publicar el servidor actualizado.
- **Repositorios y builds:** Core, Noticias y Anime/Manga pasan build; WikiGames
  pasa test y build; News y Anime/Manga pasan type-check. Home es HTML estático.
  Los cambios de revisión de Anime/Manga están en la rama local, pero no se
  pudieron publicar por rechazo de autenticación de GitHub.
- **Resultados QA local:** backend 53/53; Playwright completo sin fixture,
  76 aprobadas y 1 omitida; Playwright focal con fixture sintético, 10/10.
  La suite completa con el catálogo sintético no es comparable: su fixture añade
  una ficha al catálogo y hace fallar expectativas que asumen el catálogo real.
- **Límites:** pruebas de proveedor simuladas; no demuestran entrega, fill,
  anuncio visible ni ingresos. SSO usa identidad sintética. Builds locales no
  confirman despliegues ni la respuesta del recurso público v5.
- **Pendiente de implementar en esta etapa:** mejoras del panel/auditoría,
  misiones adicionales verificadas, shell de radio persistente e iconografía.
  La recompensa diaria existente sigue siendo la única que se valida en Wallet.
- No se crearon migraciones ni deployments. La rama de revisión ya publicada
  conserva los commits anteriores; estas remediaciones aún no están comiteadas.
  `AGENTS.md` permanece intacto y fuera del staging.

## Bloqueos y límites de la entrega

1. Se necesita una cuenta de prueba de Neon administrada por el operador. No
   compartir contraseñas, tokens ni claves en el chat; configurar accesos
   temporales fuera del repositorio.
2. El vínculo de Vercel con los repositorios privados y el proyecto exacto de
   `nexodistrito.lat` no se pudo confirmar. La disponibilidad HTTP no basta para
   confirmar permisos de despliegue.
3. El documento de Notion exige autenticación. La exportación o acceso de lectura
   es opcional para seguir, pero necesario para contrastar sus detalles.
4. `PUBLIC_PARTNER_GAMES` y variables del proveedor pueden explicar la
   diferencia entre el catálogo publicado y `partners.json`; no se leyeron sus
   valores. En local se usará un fixture sintético.
5. No se confirmó el ID de GA4 ni la configuración publicada de GTM.
6. No se comprobó entrega, fill, impresión o ingreso real de Adsterra; no se
   generó tráfico de anuncios.
7. El SHA exacto de los deployments de Vercel no está disponible. Los SHAs de
   la tabla son HEAD locales de `main`, no evidencia de una publicación activa.

## Reversión y puerta de aprobación

Las remediaciones siguen sin commit y están limitadas a archivos fuente en los
cinco repositorios. Revertirlas requiere restaurar únicamente los cambios de
revisión, sin tocar `AGENTS.md`; no hay migraciones ni estado productivo que
revertir. El catálogo sintético es solo de QA y el build de distribución se
regeneró sin él. El push a producción queda pendiente de cerrar QA, revisión de
seguridad y preparación de entrega; no se ha cambiado producción.
