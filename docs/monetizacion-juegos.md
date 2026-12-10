# Ingresos por juegos en Arcade Nexus

## Juegos externos

| Proveedor | Uso documentado | Modelo de ingresos |
| --- | --- | --- |
| [Y8, juegos para tu sitio](https://es.y8.com/games_for_your_website) | Ofrece código de inserción para los juegos listados. Sus [términos generales](https://www.y8.com/terms) limitan ciertos usos comerciales. | La página de inserción no promete ingresos al anfitrión. Antes de su uso comercial, solicita confirmación por escrito para el juego y el dominio. |
| [LifeSim](https://lifesim.com/es/embed-games) | Ofrece inserciones gratuitas para webs, blogs o aulas. | La documentación consultada no anuncia comisiones al anfitrión. |
| [GameMonetize Publishers](https://gamemonetize.com/publishers) | Permite registrar un sitio y publicar juegos con anuncios integrados por su red. | Su [FAQ oficial](https://gamemonetize.com/faq) anuncia un 45% de los ingresos de anuncios integrados para editores. El FAQ publica un mínimo de USD 30 y menciona PayPal y USDT ERC20. Confirma que el método de cobro funciona para tu cuenta, la frecuencia de anuncios y las condiciones de uso del dominio. |

## Juegos propios

El [portal de desarrolladores de Y8](https://developer.y8.com/) ofrece monetización para juegos propios publicados mediante su SDK. Este modelo paga por el rendimiento del juego distribuido. Conserva una compilación separada para distribución y revisa los términos de exclusividad y el reparto antes de aceptar un acuerdo. Umbral de Sal y Zombie Siege son candidatos por su identidad y por la duración de sus partidas.

## Afiliación de la tienda editorial

[Green Man Gaming](https://www.greenmangaming.com/affiliates/) ofrece comisiones por ventas de juegos de PC. [Rakuten Kobo](https://www.kobo.com/us/en/p/affiliate) ofrece comisiones por ventas o suscripciones válidas en su programa. Ambos requieren enlaces atribuidos al editor y su aceptación en el programa. Para Kobo, confirma la disponibilidad del programa para la tienda y audiencia objetivo.

## Medición de una prueba

En un piloto, prueba dos o tres juegos externos autorizados y compara partidas iniciadas, tiempo de juego y retorno de jugadores. Mide el ingreso efectivo por mil partidas a partir del ingreso atribuido informado por el proveedor y las partidas registradas por Arcade Nexus. Si el proveedor muestra eCPM, comprueba si corresponde al ingreso bruto o al ingreso neto del editor antes de aplicar un reparto. Una inserción gratuita por sí sola no determina ingresos.

El portal conserva el CLID de los juegos asociados de Playgama y admite los bloques de publicidad configurados en el administrador. La entrega y los ingresos se confirman en los informes del proveedor.

## Piloto integrado

1. En [Playgama Partners](https://playgama.com/partners), registra el dominio y copia dos o tres códigos del catálogo de la cuenta. Pide confirmación del control de pre-roll, mid-roll y anuncios recompensados para esos títulos. Valida requisitos de consentimiento, forma de pago, mínimos y compatibilidad comercial del alojamiento. Las cuentas HTML de prueba no generan ingresos.
2. En Vercel, configura `PUBLIC_PARTNER_GAMES` con objetos `provider`, `slug`, `title`, `description`, `mode` y `url`. Usa el atributo `src` del iframe oficial como URL, con el `clid` incluido para Playgama. La sección **Juegos asociados** se genera al activar `PUBLIC_PARTNER_PILOT=1` y recompilar. Ambos valores quedan vacíos en la configuración inicial.
3. El modo `embed` carga el reproductor al entrar a la ficha y solo admite los hosts y rutas previstos. El botón de pantalla completa se aplica al contenedor de Arcade Nexus. El modo `link` abre una página externa. Si el enlace es de afiliación, añade `"sponsored":true`. Los proveedores admitidos son Playgama, GamePix, GameDistribution, GameMonetize, LifeSim y Y8. Usa inserciones expresamente autorizadas para cada juego; un enlace de referencia no sustituye esa autorización. Para alojar un juego directamente, usa un build HTML5 propio o con una licencia de redistribución y comercialización; algunas plataformas solo autorizan el iframe.
4. En **Admin → Juegos asociados**, compara aperturas solicitadas, marcos cargados y cierres antes de la carga. La muestra incluye solo cuentas con medición habilitada. El evento de carga del iframe no garantiza que haya arrancado una partida ni que el proveedor haya mostrado un anuncio. Cierres de pestaña sin conexión también pueden quedar fuera.
5. Descarga las partidas e ingresos atribuidos por proveedor y juego del panel de socios. Para el mismo período y moneda calcula **RPM neto = 1.000 × ingresos netos de editor / partidas atribuidas**. La telemetría de Arcade Nexus sirve para identificar fricción antes del reproductor; los datos de ingresos y partidas atribuidas vienen del proveedor.

Fuentes de integración: [catálogo Playgama](https://wiki.playgama.com/playgama/for-partners/import-the-game-catalog), [estadísticas y clid](https://wiki.playgama.com/playgama/for-partners/getting-started), [GamePix](https://partners.gamepix.com/publishers), [GameDistribution](https://gamedistribution.com/publishers/partnership/), [GameMonetize](https://gamemonetize.com/publishers), [LifeSim](https://lifesim.com/es/embed-games) y [Y8](https://es.y8.com/games_for_your_website).

## Integración de Playgama

| Función | Ruta de integración |
| --- | --- |
| Catálogo y juegos alojados | Descarga el JSON desde Widgets con la sesión de socio iniciada. Usa `gameURL` con el `clid` original al preparar `PUBLIC_PARTNER_GAMES`. Playgama aloja y ejecuta el juego en el iframe. |
| Enlaces y widgets | Copia el enlace de afiliado o el código de widget desde la misma cuenta. El catálogo principal puede conservar sus fichas y usar el widget en una sección de descubrimiento independiente. |
| Anuncios en juegos alojados | Playgama informa partidas, ingresos publicitarios e ingresos por compras en Statistics. Comprueba la atribución por juego antes de presentar ingresos como verificados en el panel de Arcade Nexus. |
| Anuncios en juegos alojados por Arcade Nexus | Para un juego autorizado e integrado con Bridge, usa `platform_id=standalone`, carga `common.v0.2.js` antes de `wrap-host.v1.js` e inicializa `PlaygamaWrapHost.init` con el iframe, `clid`, `gameId` y el origen exacto del juego. Aplica consentimiento y el beneficio sin anuncios. |
| API y misiones | Bridge expone métodos dentro del juego. La tabla de compatibilidad de Platform indica qué plataformas reciben cada evento. La guía de iframes para socios no documenta eventos de progreso para el sitio que inserta el juego. Para una misión de completar nivel se necesita una señal de progreso por sesión del título elegido. Sin esa señal, el tiempo con el reproductor visible solo mide exposición al reproductor. |

Las guías de socios describen una exportación JSON para el catálogo y el panel Statistics para consultar resultados. Una sincronización automática de catálogo o ingresos requiere que Playgama confirme y documente una API de socios accesible a la cuenta. Para las misiones, pide también el contrato de eventos que el iframe entrega al sitio anfitrión y los títulos compatibles.

[Catálogo](https://wiki.playgama.com/playgama/for-partners/import-the-game-catalog) · [Widgets](https://wiki.playgama.com/playgama/for-partners/embed-the-widget) · [Estadísticas](https://wiki.playgama.com/playgama/for-partners/getting-started) · [Alojamiento propio y anuncios](https://wiki.playgama.com/playgama/guides/deploy-a-game-on-your-own-domain/deploy-by-yourself) · [Eventos por plataforma](https://wiki.playgama.com/playgama/bridge-sdk/api/platform)

En las fichas de juegos propios, el bloque de publicidad reutiliza el banner de Adsterra configurado en `home-feed`. Aparece debajo del contenido y queda sujeto al consentimiento y al beneficio sin anuncios. El estado de carga del script no confirma una impresión.

La API Tasks de Bridge define misiones dentro de un juego que integra el SDK. El juego declara los objetivos en su configuración, reporta cambios con `bridge.tasks.addProgress` y consulta o reclama recompensas mediante Bridge. Para acreditar Nexus Credits por una misión en un juego alojado por Playgama, se requiere un mecanismo de validación de progreso por sesión que el servidor de Arcade Nexus pueda comprobar. El tablero actual usa las puntuaciones verificadas del portal y conserva la acreditación transaccional. [API Tasks](https://wiki.playgama.com/playgama/bridge-sdk/api/tasks)
