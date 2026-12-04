# Arcade Nexus

Portal de 15 juegos de navegador y API con Neon Postgres y Neon Auth. El frontend se publica en Vercel y reenvía `/api/*` a Neon Functions. Las partidas siguen disponibles sin cuenta.

## Desarrollo

```sh
cd backend
npm ci
npm test
npm run build
npm run build:portal
```

El bundle de Neon se genera en `backend/dist/index.mjs` y el portal listo para Vercel en `public/`. Se necesita Node.js 22 o posterior para desarrollo y Node.js 24 en Neon Functions.

Para usar la API local con la base correspondiente, configura `DATABASE_URL` y `NEON_AUTH_URL` siguiendo [backend/.env.example](backend/.env.example). Para un frontend en otro origen, configura `APP_ORIGIN`. Aplica las migraciones desde `backend/` con `npm run migrate` y arranca con `npm start`. En Neon Functions, Neon inyecta Postgres y el URL de Auth como variables de entorno. Las migraciones se ejecutan antes de publicar la API.

Consulta [la documentación del backend](backend/README.md) para ver el contrato HTTP, la configuración del primer administrador y el alcance de las pruebas.
