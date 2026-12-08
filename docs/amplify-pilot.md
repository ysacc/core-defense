# Piloto de Arcade Nexus en Amplify

El manifiesto `amplify.yml` compila el frontend existente y publica `public/`. Los datos y la identidad siguen en Neon. Las reglas candidatas están en [amplify-rewrites.json](amplify-rewrites.json) y requieren aplicación y validación en el proyecto de Amplify. Mantén DNS y producción en Vercel durante el piloto.

La raíz contiene un `package.json` para el flujo automático de Amplify. Si la consola conserva una configuración propia, usa `npm install` para instalar, `npm run build` para compilar y `public` como carpeta de salida. La compilación instala las dependencias fijadas en `backend/package-lock.json`.

## Preparación del piloto

1. Verifica en la cuenta y región de AWS que Amplify Basic está disponible a US$0, que el uso comercial previsto cumple sus condiciones y que no se habilitaron planes ni recursos con cargos. Revisa el comportamiento al superar las cuotas. Usa primero el dominio temporal de Amplify.
2. Configura el repositorio y las reglas candidatas. Mantén `PUBLIC_SITE_ORIGIN=https://games.nexodistrito.lat` para que canonical y sitemap sigan indicando producción. Define `PUBLIC_ROBOTS_NOINDEX=1` para excluir el piloto de los buscadores.
3. Si necesitas probar todo el catálogo asociado, replica las variables públicas de Playgama tal como están en Vercel. No migres variables secretas ni habilites proveedores nuevos. La UI de anuncios existentes y de verificación de AdSense está restringida al host de producción.
4. Valida primero el proxy de solo lectura con `/api/games`. En `/identity/get-session` comprueba que se preserven `Cache-Control: private, no-store` y las cookies de sesión cuando correspondan. El POST de identidad rechaza hosts sin autorización. Configura el hostname exacto del piloto como origen de confianza en una función o entorno de prueba de Neon y en Neon Auth antes de verificar registro, sesión, cookies, cierre de sesión y llamadas autenticadas. No sustituyas el origen principal de producción.
5. Comprueba que las reescrituras 200 conserven método, cuerpo, cabeceras y `Set-Cookie`. Verifica invitaciones, catálogo, funciones de juego, pantallas completas, touch, portadas, modo sin conexión, identidad y las URLs canónicas. No uses un rewrite global a index.html para ocultar 404.
6. Mide solicitudes y transferencia en el panel de Amplify y en Vercel durante ventanas comparables. Comprueba que el proxy preserve las políticas de caché y de seguridad antes de un corte; el piloto todavía no acredita equivalencia de infraestructura.

## Estado

Manifiesto y reglas preparados. En este entorno no se encontró acceso configurado a AWS, por lo que no se creó un despliegue paralelo ni se comprobó la elegibilidad comercial de la cuenta. DNS y datos permanecen en sus servicios actuales.

- [Precios y cuotas de AWS Amplify](https://aws.amazon.com/amplify/pricing/)
- [Rewrites y redirecciones de Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/redirects.html)
