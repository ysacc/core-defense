import pg from 'pg';
import { createApp } from './app.mjs';
import {adsterraConfig,displayConfig} from './monetization.mjs';
import { neonVerifier } from './auth.mjs';

const { DATABASE_URL, NEON_AUTH_URL, APP_ORIGIN, PORT = 3000 } = process.env;
if (!DATABASE_URL || !NEON_AUTH_URL) {
  throw new Error('DATABASE_URL and NEON_AUTH_URL are required');
}
const pool = new pg.Pool({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 });
pool.on('error', () => console.error('Database pool connection lost'));
const app = createApp(pool, neonVerifier(NEON_AUTH_URL), { origin: APP_ORIGIN, adsensePublisher:displayConfig(process.env), adsterra:adsterraConfig(process.env) });
app.addHook('onClose', () => pool.end());
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => app.close());
try {
  await app.listen({ host: '0.0.0.0', port: Number(PORT) });
  console.log('Arcade Nexus API listening on port ' + PORT);
} catch {
  console.error('Arcade Nexus API failed to start');
  process.exitCode = 1;
  await app.close();
}
