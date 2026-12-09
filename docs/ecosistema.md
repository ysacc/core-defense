# Ecosistema digital · Arquitectura y hoja de ruta

La prioridad es monetizar Arcade Nexus. El [plan de lanzamiento comercial](monetizacion.md) detalla presupuesto y criterios de activación. Anime Wiki, Noticias y el portal principal tendrán repositorios, despliegues y ciclos de entrega independientes. Las aplicaciones compartirán contratos y componentes a medida que aparezca un segundo consumidor real. El [plan maestro de Notion](https://app.notion.com/p/42a82437686681c1a4c9ed0375e2bae0) y este documento recogen las decisiones de producto y de implementación.

## Inventario verificado

| Producto | Evidencia | Estado |
| --- | --- | --- |
| Juegos | [Arcade Nexus en producción](https://core-defense-pied.vercel.app/) · [Repositorio](https://github.com/ysacc/core-defense) | Vercel sirve el portal. Fastify corre en Neon Functions y usa Neon Postgres y Neon Auth. Hay 15 juegos publicados. |
| Anime Wiki | [AnimeFlv](https://github.com/ysacc/AnimeFlv) · [Package de AnimeFlv](https://github.com/ysacc/AnimeFlv/blob/main/package.json) | Proyecto React/Vite relacionado con anime. El README y el paquete no acreditan que sea la Wiki prevista. Sin URL pública confirmada. |
| Noticias | [Frontend de generación de artículos](https://github.com/ysacc/Front-IA-Generator-Article) · [Backend de generación de artículos](https://github.com/ysacc/Back-IA-Generator-Article) | Repositorios privados candidatos. La inspección de README y package.json en la raíz devolvió 404. Su relación con el portal de Noticias y su publicación siguen por verificar. |
| Portal principal | [Plan maestro](https://app.notion.com/p/42a82437686681c1a4c9ed0375e2bae0) | Marca y dominio pendientes. Sin URL pública confirmada. |
| Administración y API | [Contrato vigente de Arcade Nexus](../backend/README.md) | Existen el panel protegido y la API de Juegos. La administración central multiproducto queda para cuando exista un segundo consumidor. |

La revisión incluyó los repositorios disponibles bajo `ysacc`, los 48 proyectos visibles del equipo de Vercel y los seis proyectos visibles de Supabase. Ningún proyecto de Supabase verificado corresponde a Juegos, Anime Wiki o Noticias. La revisión de los proyectos y el plan de Notion permite identificar Juegos como el único despliegue público confirmado de este portafolio.

## Decisiones de arquitectura

- **Juegos.** Next.js sirve la portada en Vercel; las páginas de juego y las rutas existentes siguen publicándose como archivos estáticos durante una migración gradual. Conservar Fastify, Neon Auth y Neon Postgres. El plan de Notion ratifica Neon para Juegos. Vercel es el destino de producción documentado. El repositorio también contiene `amplify.yml`; su uso actual no está verificado y se conserva hasta confirmarlo. Next.js y TypeScript son la base para rutas nuevas o migradas. Supabase permanece como opción si existe un producto que ya lo use o una necesidad de datos independiente.
- **Navegación.** Configurar `PUBLIC_ECOSYSTEM_HOME_URL`, `PUBLIC_ANIME_WIKI_URL` y `PUBLIC_NEWS_URL` en el entorno de compilación de Vercel cuando haya destinos reales. Cada valor debe ser una URL HTTPS pública sin credenciales, parámetros ni fragmento. La compilación genera únicamente los enlaces configurados. Los dominios de ejemplo, los repositorios y las vistas protegidas quedan fuera de la navegación pública.
- **Contenido entre aplicaciones.** Empezar con enlaces. Cuando exista una API de contenido, publicar un contrato de lectura versionado con ID, título, enlace canónico, fecha y fuente. Usar un consumidor del lado servidor con timeout y caché de contenido público. Mantener sesiones y claves fuera de solicitudes entre productos.
- **Identidad y permisos.** Mantener las sesiones actuales de Juegos. Al incorporar el segundo producto con cuentas, evaluar un emisor común compatible con ambos, validación de emisor y audiencia en cada servidor y cookies propias por aplicación. Mapear el sujeto del proveedor a un identificador de perfil estable. Mantener los roles por producto y auditar cambios de permiso.
- **Créditos, recompensas y pagos.** Reutilizar el contrato de Wallet donde tenga sentido. Una única API autorizará los movimientos, con claves de idempotencia por evento y conciliación del libro mayor. Mantener el saldo y los permisos fuera de decisiones de IA. Suscripciones y cobros quedan para después de validar uso comercial, términos y proveedor.
- **Analítica, diseño y operaciones.** Reutilizar primero las definiciones de eventos, consentimiento, auditoría y componentes visuales. Extraer paquetes cuando dos productos necesiten el mismo comportamiento. El panel central empieza por métricas agregadas de solo lectura. Cada producto conserva su CMS, datos de dominio y permisos editoriales.
- **Marca y DNS.** Usar los despliegues públicos existentes durante desarrollo. Definir el dominio raíz y los subdominios de Juegos, Anime, Noticias, Admin y API cuando se elija la marca. Verificar las condiciones de uso comercial del alojamiento antes de monetizar. La configuración de publicidad permanece desactivada.

## Fases y criterios de avance

| Fase | Entrega | Criterio de avance |
| --- | --- | --- |
| 0. Juegos y base común | Arcade Nexus estable, enlaces configurables, documentación de arquitectura | Catálogo y API pública verificados en producción. Primero resolver OTP con buzón de prueba, aceptar un administrador real y completar la revisión de preparación comercial. |
| 1. Anime Wiki, después del hito comercial de Juegos | Confirmar repositorio y fuente autorizada. Catálogo de anime, manga y fichas canónicas. Búsqueda, géneros y calendario | Fuente y derechos de uso documentados, QA de búsquedas y URLs públicas verificadas. Luego listas, favoritos, rankings y comunidad moderada. |
| 2. Noticias | Confirmar propiedad del código. CMS con fuentes verificables, atribución, revisión y publicación programada. Empezar con tecnología, IA, anime y videojuegos | Cada nota conserva enlace a la fuente original y pasa revisión de duplicidad y aprobación editorial. Luego newsletter, notificaciones y recomendaciones con consentimiento. |
| 3. Portal principal | Directorio, juegos destacados, noticias recientes y anime popular desde contratos públicos | Los tres productos tienen URLs verificadas y el portal puede degradar sus listados si una API falla. |
| 4. Servicios compartidos | Identidad y perfiles, contratos de analítica, experiencia común y Wallet donde corresponda | Dos integraciones reales, permisos y privacidad probados, migración reversible y sin duplicación de saldos. |
| 5. Monetización | Publicidad, afiliados, suscripciones y servicios digitales | Dominio, hosting y cuentas autorizados, revisión de políticas y consentimiento, callbacks verificables y pruebas de fraude e idempotencia. |

## Jev y decisiones asistidas

Vercel publica `typesafe-ai/jev` y la versión fija `typesafe-ai/jev-1.14.0`, con contexto de 32K y tarifa de entrada publicada de USD 0,04 por millón de tokens. La tabla publica un guion para la salida. El gateway admite AI SDK en TypeScript, cliente TypeSafe y HTTP directo. Las llamadas se facturan a través del gateway. [Catálogo y precios](https://vercel.com/ai-gateway/models/labs/typesafe-ai) · [Opciones de integración](https://vercel.com/changelog/ai-gateway-now-supports-typesafe-clients-and-http-api-for-jev)

Conviene evaluar Jev en un servicio interno cuando haya un corpus autorizado y presupuesto aprobado. Usar casos etiquetados de duplicados, relevancia, clasificación y spoilers, medir precisión y falsos positivos y conservar revisión humana para moderación o publicación. Un modelo generativo separado puede redactar resúmenes con fuentes citadas. Las funciones críticas de identidad, créditos y suscripciones permanecen en el código determinista. Esta fase verificó documentación y precios publicados. Las credenciales, llamadas facturables y evaluación práctica quedan pendientes.
