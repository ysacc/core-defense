# Monetización de Arcade Nexus

Juegos es el primer producto comercial. Empezar por publicidad display en el catálogo y medir el resultado antes de extenderla a las partidas. Anime Wiki y Noticias conservan su lugar en el roadmap después de este hito.

## Orden de lanzamiento

1. **Dominio y alojamiento.** Elegir el dominio definitivo, el titular y el presupuesto. Confirmar el plan actual de Vercel en Billing antes de activar ingresos. Los términos de Hobby permiten uso personal no comercial. Verificar el costo total de un plan comercial o de otro alojamiento compatible incluyendo tráfico, base de datos y dominio. La compra y cualquier cambio de plan requieren autorización. [Política de Vercel](https://vercel.com/docs/limits/fair-use-guidelines)
2. **AdSense display.** Configurar el dominio y el origen de compilación. Usar el identificador de editor de la cuenta en `PUBLIC_ADSENSE_PUBLISHER_ID` y el host registrado en `PUBLIC_ADSENSE_SITE_HOST`. El build genera el archivo `/ads.txt` y la meta de verificación. Comprobar ambos por HTTPS en el dominio definitivo y enviar el sitio a revisión. Habilitar únicamente al obtener estado Ready y completar la revisión de privacidad. [Alta y verificación del sitio](https://support.google.com/adsense/answer/12131223)
3. **Privacidad y control operativo.** Identificar al responsable, publicar contacto y proceso para ejercer derechos y acordar retención. Configurar la gestión de consentimiento de publicidad según el mercado. La opción actual autoriza analítica propia. Para servir anuncios en las regiones cubiertas por los requisitos de Google, verificar su CMP certificada con TCF. [Requisitos para editores](https://support.google.com/adsense/answer/13554116)
4. **Piloto de display.** Medir primero catálogo y dispositivos. Activar una ubicación de bajo impacto por vez. Comparar sesiones, duración, rendimiento y páginas vistas con la línea base. Medir ingresos y RPM con datos del proveedor. Mantener los espacios de juego fuera del piloto inicial.
5. **Afiliación.** Publicar únicamente programas aceptados y destinos verificados. El portal muestra la etiqueta de afiliación junto al enlace. Medir conversiones con reportes de la red. Confirmar condiciones comerciales antes de publicar.
6. **Anuncios voluntarios en juegos.** Confirmar acceso a H5 Games Ads. Probar oferta explícita, cierre y continuidad de la partida. El callback del navegador solo informa el estado de visualización. Una recompensa persistente exige una prueba autenticada de proveedor, límites e idempotencia en el servidor. La integración actual no acredita créditos por anuncios. [Acceso al programa H5](https://developers.google.com/ad-placement/docs/signup) · [API de ubicaciones](https://developers.google.com/ad-placement/apis)
7. **Suscripciones.** Evaluar después de comprobar recurrencia, costos y conversión. Mantener créditos virtuales separados de cobros y conciliación.

## Presupuesto y umbral

Para display, `ingreso bruto = páginas vistas monetizadas × RPM de página / 1000`. El punto de equilibrio aproximado es `costo mensual / RPM × 1000`. Por ejemplo, con un costo hipotético de USD 25 al mes, el umbral sería 25 000 páginas vistas monetizadas con RPM de USD 1 o 12 500 con RPM de USD 2. Son escenarios matemáticos, no métricas del proyecto. Usar el RPM y los costos reales para decidir si ampliar el piloto.

## Dominio y verificación

- El catálogo se publica en [games.nexodistrito.lat](https://games.nexodistrito.lat/). La compilación utiliza ese origen para canonical, sitemap, robots y Open Graph. La variable `PUBLIC_SITE_ORIGIN` puede sustituirlo.
- Para la revisión de AdSense se presenta `nexodistrito.lat`. El dominio raíz debe abrir el sitio o redirigir al subdominio. Comprueba que `https://nexodistrito.lat/ads.txt` redirige preservando el path cuando se configure el identificador de editor. Google inicia el rastreo desde el dominio raíz. [Guía oficial de rastreo de ads.txt](https://support.google.com/adsense/answer/7679060)
- El identificador público tiene el formato `pub-…`. Configura `PUBLIC_ADSENSE_SITE_HOST=games.nexodistrito.lat` cuando ese subdominio sea el origen de compilación. El archivo de verificación y la meta no activan anuncios.

## Configuración disponible

La ruta de verificación se genera solo cuando se configuran el host definitivo y el identificador público. Usa `PUBLIC_SITE_ORIGIN=https://<dominio-definitivo>`. El build rechaza identificadores inválidos, un host distinto del origen y los alias `vercel.app` como dominio editorial. La verificación no carga scripts publicitarios. No se compró dominio, contrató alojamiento ni solicitó revisión de cuenta en esta fase.

## Línea base del catálogo

El informe administrativo **Vistas del catálogo con consentimiento** cuenta cargas de la home por día UTC en los últimos 30 días, desde el despliegue de la medición. Reintentos de la misma carga comparten identificador. El informe solo incluye navegadores que activaron la analítica propia, por lo que representa una muestra y no el tráfico total ni las impresiones de AdSense. Los visitantes pueden cambiar su preferencia en Privacidad. El endpoint `GET /api/admin/catalog-traffic` requiere un perfil administrador.

## Operación del panel

- **Monetización** muestra 30 fechas UTC de reportes, ingresos estimados, costos, resultado estimado, impresiones y eCPM. El eCPM divide el ingreso entre impresiones de anuncios. Las vistas del catálogo con consentimiento se miden por separado.
- **Ingresos y costos** permite copiar el informe diario del sitio desde AdSense en USD. Usa una fecha por registro de acuerdo con la zona horaria del informe en AdSense. Si vuelves a guardar la misma fecha, el nuevo importe reemplaza al anterior. Consulta la auditoría para identificar quién lo editó. Los ingresos de AdSense son estimados hasta su conciliación. La carga es manual.
- **Juegos por partidas iniciadas** compara inicios, cierres de 10 segundos a 4 horas y duración media en sesiones de usuarios con cuenta. El ranking mide actividad. La publicidad del catálogo se reporta a nivel de sitio.
- **Publicidad** permite preparar las ubicaciones y apagar la publicación. El piloto utiliza únicamente `home-feed` con proveedor `adsense` y el ID numérico de un bloque display. Las otras ubicaciones siguen reservadas.

## Habilitar el piloto

1. Confirmar que AdSense muestra el sitio listo, que el plan permite uso comercial y que los datos legales y de privacidad están publicados.
2. Integrar una CMP certificada por Google en producción y verificar `__tcfapi`. Mantener Auto ads apagado para limitar el piloto al bloque explícito.
3. Crear un bloque display en AdSense. Configurar la función Neon con `ADSENSE_DISPLAY_CLIENT=ca-pub-…` y `ADSENSE_DISPLAY_ENABLED=true`. En el panel, editar `home-feed`, introducir el ID numérico y activar la ubicación. La preferencia local y la señal de la CMP deben permitir la carga.
4. Verificar que rechazar consentimiento bloquea el script. Para detener el piloto, desactivar `home-feed` o quitar el interruptor de la función Neon.

La migración aditiva `db/009-monetization-report.sql` crea los reportes diarios. Aplicarla antes de desplegar la función que lee el panel.
