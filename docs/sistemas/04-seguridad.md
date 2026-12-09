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

### Hallazgo de hardening — bajo, resuelto localmente

La revisión anterior observó que `app/site.ts` resolvía hosts distintos a Manga como Anime. El control fue endurecido: solo `anime.nexodistrito.lat`, `manga.nexodistrito.lat` y los hosts de desarrollo local reciben páginas válidas; hosts desconocidos y previews no autorizadas reciben 404. La comprobación de host está en `site.allowed` y se aplica a las fichas y a los Route Handlers Anime. Esta corrección está en la rama local de `nexodistrito-wiki`; no se ha desplegado.

### Riesgos residuales

- Adsterra no expone en este adaptador una señal verificable de anuncio rellenado; `provider-script-loaded` significa solo que cargó el script, no que se mostró un anuncio. `data-ad-status` de AdSense permite distinguir `filled`/`unfilled`, pero tampoco acredita una impresión o ingreso.
- La integración Anime1V no está activada: no se verificó una instancia operativa, su payload ni los derechos sobre datos extraídos. La API permanece editorial y no hace solicitudes externas.
- Los casos Playwright usan respuestas simuladas; la prueba del iframe Playgama requiere `NEXUS_PARTNER_FIXTURE=1` y fue omitida para no contactar al proveedor.
- No se hizo un escaneo histórico de secretos ni se probó configuración, CSP, cookies o entrega real en producción. La instalación de dependencias reportó cero vulnerabilidades; no sustituye un escaneo de secretos o una auditoría de producción.

## Addendum — identidad compartida, consentimiento y medición (2026-12-09)

### Alcance y evidencia

Revisión local de `backend/identity-proxy.mjs`, `backend/server.mjs`, `backend/auth.mjs`, `backend/portal/account.mjs`, `nexo-common.js`, los rewrites de Home/News/Wiki/WikiGames, el aislamiento de hosts y API Anime, y la medición de visitas. No se usaron credenciales, no se consultó Neon ni se contactó a producción.

Controles confirmados:

- El proxy acepta solo rutas y métodos de identidad explícitos; limita los cookies reenviados al prefijo Neon, usa `redirect: manual`, tiempo máximo de espera y `private, no-store`.
- Los cookies de sesión conservan `Secure` y `HttpOnly`, quedan bajo `/identity` y usan `SameSite=Lax`. Solo los seis orígenes canónicos reciben `Domain=.nexodistrito.lat`; las dos previews permitidas reciben cookies host-only.
- La validación JWT exige firma EdDSA, issuer/audience, vencimiento y sujeto no anónimo. No encontré tokens de sesión en `localStorage`; el cliente consulta la sesión mediante `/identity`.
- Los errores upstream del proxy ahora registran únicamente acción y tipo de error; una prueba confirma que el detalle potencialmente sensible no se escribe en logs.
- `returnTo` permite solo los seis orígenes HTTPS registrados y destinos localhost en desarrollo; el E2E con Auth/API simulados confirma que un destino externo no redirige.
- Anime y sus API rechazan hosts no permitidos y la edición Manga; la API limita parámetros y pagina datos editoriales sin solicitudes a proveedores externos.
- La recompensa diaria se valida en servidor y las pruebas existentes verifican acreditación única. La medición de Home no participa en el Wallet.

### Hallazgos y riesgos residuales

| Nivel | Hallazgo | Evidencia e impacto | Acción recomendada |
| --- | --- | --- | --- |
| Medio, condicionado | Sin límite local para solicitudes de autenticación | `/identity` permite inicio/registro, OTP y recuperación, pero no tiene limitador local. Si Neon Auth no impone límites suficientes, puede facilitar abuso de OTP, fuerza bruta o consumo del servicio. No se verificaron los límites del proveedor. | Confirmar límites y controles anti-abuso de Neon Auth; aplicar límites en el borde o un limitador compartido. No confiar en `X-Forwarded-For` sin verificar el proxy que lo establece. |
| Medio, condicionado | Cookie de sesión compartida entre subdominios | `Domain=.nexodistrito.lat` es necesario para compartir la sesión, pero el navegador enviará el cookie a cualquier subdominio de ese dominio bajo `/identity`. Un subdominio abandonado, tomado o no confiable podría exponer la sesión a su servidor. No hay evidencia de un subdominio comprometido. | Mantener inventario de DNS, retirar subdominios obsoletos y limitar la publicación a equipos confiables. Evaluar autenticación centralizada si se incorporan subdominios no confiables. |
| Medio, condicionado | Las previews permitidas usan el proveedor de identidad compartido | `core-defense-pied.vercel.app` y `core-defense-ysaccs-projects-8e767a4b.vercel.app` están en la lista de orígenes aceptados. Sus cookies son host-only, pero el proxy sigue permitiendo usar las rutas Neon. No se verificó si ambas previews están protegidas por Vercel. | Confirmar protección de acceso y uso previsto; eliminar del allowlist las previews que no requieran autenticación o que no estén protegidas. |
| Bajo | El contador de visitas es falsificable | `/api/activity/district-view` comprueba `Origin` y `Sec-Fetch-Site`, controles útiles contra solicitudes desde navegadores de terceros, pero un cliente HTTP puede falsificar ambas cabeceras y repetir el POST. Puede inflar el contador administrativo; no acredita visitantes únicos, impresiones ni ingresos. | Mantenerlo etiquetado como cargas declaradas, no usarlo como dato financiero y añadir deduplicación/límites server-side si guía decisiones comerciales. |

La cookie compartida y la lista cerrada de aplicaciones reflejan la arquitectura elegida; los riesgos de subdominios y previews dependen del control operativo de DNS y despliegues. El script común de Home es además un punto central de confianza, cargado por los otros sitios sin SRI; no encontré interpolación de datos del usuario en su HTML, pero su integridad debe protegerse mediante control de cambios y despliegues. Sigue sin haber una CSP global, tal como se indicó en la revisión anterior.

### Validación y conclusión

- `npm test` del backend: 53/53 aprobadas.
- Playwright completo: 71 aprobadas, 1 omitida por requerir el fixture opcional de Playgama.
- Build local de portal/Next aprobado; las pruebas cubrieron retorno externo, cookies sintéticas, consentimiento y aislamiento de host.
- No se repitió `npm audit` ni se ejecutó un escaneo de secretos en esta etapa. El resultado previo de dependencias no sustituye una auditoría nueva. No se enviaron manifests, código o datos a servicios externos.

No encontré hallazgos críticos o altos en el alcance revisado. La autenticación real entre los seis dominios, límites de Neon Auth, protección de previews y estado actual de DNS permanecen pendientes de verificación antes de considerar completa la preparación para producción.

## Addendum — auditoría de la publicación del acceso compartido (2026-12-09)

### Alcance y controles revisados

Se revisaron los cambios locales de `backend/portal/nexo-common.js`, `backend/build-portal.mjs`, los rewrites de identidad de los cinco sitios y las pruebas añadidas. No se usaron cuentas reales, secretos, conexiones de escritura ni escaneos externos.

- `identityProxy` limita rutas/métodos y orígenes, reenvía solo cookies Neon, aplica `private, no-store` y establece las cookies de sesión con `Secure`, `HttpOnly`, `SameSite=Lax` y `Path=/identity`. `Domain=.nexodistrito.lat` solo se aplica a los seis orígenes canónicos; las previews permitidas reciben cookies host-only.
- La cuenta hace solicitudes de identidad al origen actual y no guarda tokens en `localStorage`. `returnTo` se genera desde la ruta actual y la página de cuenta permite solo los seis orígenes registrados (o localhost en desarrollo).
- Las fichas de juegos asociados ya no ofrecen navegación a Playgama ni enlaces de Privacidad; el iframe conserva sandbox sin permisos de popups o navegación superior. Las pruebas locales revisan enlaces de salida y fullscreen.
- Las pruebas focalizadas de proxy y rewrites pasaron 8/8. Las pruebas de sesión compartida siguen siendo sintéticas y no reemplazan una comprobación con Neon real.

### Hallazgos y riesgos residuales

| Nivel | Hallazgo | Evidencia e impacto | Acción |
| --- | --- | --- | --- |
| Medio, condicionado | Sesión compartida en todos los subdominios | El cookie de sesión tiene `Domain=.nexodistrito.lat`; cualquier subdominio bajo ese dominio recibe cookies en `/identity`. No se encontró evidencia de un subdominio comprometido. | Mantener inventario y control de DNS/despliegues de los seis hosts antes de habilitar SSO en todos ellos. |
| Medio, validación pendiente | Sesión real no probada entre dominios | Playwright simula el cookie y el servicio de identidad; las pruebas unitarias verifican el rewrite de cookies, pero no prueban una cuenta real ni el comportamiento remoto de Vercel/Neon. | Hacer smoke test con una cuenta de prueba después de publicar el asset y antes de declarar SSO operativo. Nunca compartir credenciales por chat. |
| Bajo, integridad | Script compartido sin SRI | Home, Noticias, Anime/Manga y WikiGames cargan JavaScript desde `games.nexodistrito.lat`; una alteración del asset afecta a todos esos sitios. El origen pertenece al mismo ecosistema, pero centraliza confianza. | Restringir cambios y despliegues del asset; mantener revisión de cambios y verificar el hash/versionado en cada release. |
| Medio, configuración pendiente | Contenedor GTM no auditado | El código solo solicita GTM tras consentimiento analítico y mantiene `ad_storage` denegado, pero no se inspeccionó la configuración publicada del contenedor `GTM-T5SSLH97` ni sus etiquetas. | Confirmar etiquetas, Consent Mode y el ID GA4 en GTM antes de afirmar medición o cumplimiento efectivo. |
| Operativo, bloqueante para SSO visible | Asset común devuelve 404 en producción | La petición pública a `https://games.nexodistrito.lat/nexo-common.js?v=3` respondió 404. Las aplicaciones consumidoras no pueden ejecutar el login compartido hasta que Core publique ese asset. | Publicar Core primero y confirmar HTTP 200 y tipo JavaScript antes de actualizar/validar consumidores. |

No se encontraron vulnerabilidades críticas o altas en el alcance de esta revisión. No se repitió `npm audit`, no se ejecutó un escaneo de secretos y no se verificó la autenticación real, los límites antiabuso de Neon Auth, la protección de previews ni el inventario DNS. Los riesgos condicionados anteriores permanecen abiertos; no deben presentarse como controles verificados.

### Verificación posterior a publicación

El 2026-12-09 se publicó el asset en Core (`487b620`); la URL antes observada con HTTP 404 respondió después HTTP 200 y con tipo JavaScript. Los consumidores publicados muestran la referencia al asset en sus respuestas HTTP. Esto corrige el bloqueo de disponibilidad descrito arriba, pero no cambia la limitación de que Auth real no se probó. No se comprobó la configuración efectiva de GTM ni el estado de DNS.

## Addendum — revisión de remediación del dictamen (2026-12-09)

### Alcance

Revisión manual del diff local en consentimiento compartido, retorno de login,
callbacks de AdSense, carga de iframe Playgama y cambios de referencia a
`nexo-common.js?v=5`. No se revisó integralmente la infraestructura, la
configuración de proveedores ni la autenticación real.

### Controles verificados

- Las preferencias heredadas específicas de Games ya no autorizan publicidad o
  analítica en los demás dominios; se solicita una nueva elección.
- La sincronización periódica relee solamente los dos booleanos de la cookie
  compartida y emite cambios locales. No comparte credenciales ni tokens.
- El retorno sigue sujeto a la allowlist y ahora conserva query y fragmento.
- El callback AdSense comprueba que la solicitud siga activa; al revocar se
  limpian el loader y el observador, evitando pedir un espacio publicitario
  después de revocar.
- El iframe de Playgama no se monta antes de aceptar la categoría que describe
  publicidad y contenido de terceros; se conserva el sandbox existente, sin
  permisos de navegación superior.
- El `npm ci` ejecutado para la compilación Core reportó cero vulnerabilidades
  conocidas. No se hizo un nuevo escaneo integral de dependencias ni un escaneo
  histórico de secretos.

No se identificaron vulnerabilidades críticas o altas introducidas por este
diff. No se observaron interpolaciones de datos de usuario ni cambios de
autenticación, Wallet, API de premios o esquema.

### Riesgos residuales

- Un script de proveedor cuya descarga ya comenzó no puede deshacerse
  retroactivamente; el guard evita la solicitud posterior del espacio
  publicitario.
- El significado legal y operativo de agrupar anuncios y contenido externo en
  una sola preferencia requiere confirmación del operador y de los proveedores.
- Los servicios de identidad, eventos GA4, impresiones y atribución continúan
  probados con fixtures o pendientes.
- El dictamen señaló que producción devuelve contenido antiguo para v3 y v4;
  la nueva referencia v5 aún no está publicada ni verificada.
- La rama Anime/Manga sigue local porque GitHub rechazó su autenticación; no hay
  preview confirmado para todos los consumidores.

Este resultado se limita al diff y a la evidencia local. No autoriza declarar
lista la integración en producción ni reemplaza la revisión del despliegue.
