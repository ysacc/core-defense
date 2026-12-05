# Posicionamiento de Arcade Nexus

La versión pública usa `https://games.nexodistrito.lat` como origen canónico. El dominio raíz redirige al portal y su ruta `/ads.txt` lleva al archivo publicado para verificar AdSense.

## Contenido rastreable

- Los 15 juegos tienen una ficha canónica con controles, consejos redactados a partir del juego y enlaces a fichas de la misma categoría cuando existen.
- Cuatro páginas de categoría enlazan a los juegos mediante HTML. El inicio incluye un directorio de fichas para navegadores sin JavaScript. El sitemap incluye ambas clases de página.
- Las páginas internas de tres motores y la página offline llevan `noindex`. Las fichas son las páginas públicas que se quiere posicionar.
- La compilación genera el HTML, la metadata y el sitemap desde el catálogo local versionado. Al publicar un juego nuevo, añade su ficha y consejo editorial a la misma compilación.

## Medición

Registrar la propiedad de dominio `nexodistrito.lat` en Search Console, verificarla con el TXT que Google asigna y enviar `https://games.nexodistrito.lat/sitemap.xml`. Comprobar en Inspección de URLs una ficha y una categoría y revisar el canónico seleccionado. Con datos suficientes, comparar impresiones, clics y CTR por página y consulta. Las pruebas de publicación confirman disponibilidad y rastreabilidad técnica. La indexación y las posiciones se observan en Search Console después del rastreo.
