import pg from 'pg';
import { identityProxy } from './identity-proxy.mjs';
import { createApp } from './app.mjs';
import {adsterraConfig,displayConfig} from './monetization.mjs';
import { neonVerifier } from './auth.mjs';

const { DATABASE_URL, NEON_AUTH_URL, APP_ORIGIN, PORT = 3000 } = process.env;
if (!DATABASE_URL || !NEON_AUTH_URL) {
  throw new Error('DATABASE_URL and NEON_AUTH_URL are required');
}
const pool = new pg.Pool({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 });
pool.on('error', () => console.error('Database pool connection lost'));
const appOrigin = APP_ORIGIN ?? 'http://localhost:3175';
const app = createApp(pool, neonVerifier(NEON_AUTH_URL), { origin: appOrigin, adsensePublisher:displayConfig(process.env), adsterra:adsterraConfig(process.env), shrinkMeToken:process.env.SHRINKME_API_TOKEN?.trim(), adsterraApiKey:process.env.ADSTERRA_API_KEY?.trim() });
const forwardIdentity = identityProxy(NEON_AUTH_URL, appOrigin);
app.route({
  method: ['GET','POST'],
  url: '/identity/*',
  handler: async (request, reply) => {
    const headers = new Headers();
    for (const name of ['origin','cookie','content-type','user-agent','x-neon-client-info']) {
      const value = request.headers[name];
      if (typeof value === 'string') headers.set(name,value);
    }
    const url = new URL(request.url, `http://${request.headers.host ?? 'localhost'}`);
    const payload = request.body === undefined ? undefined : Buffer.from(JSON.stringify(request.body));
    const response = await forwardIdentity(new Request(url,{method:request.method,headers,body:payload}),payload);
    for (const [name,value] of response.headers) {
      if (name !== 'set-cookie') reply.header(name,value);
    }
    const cookies = response.headers.getSetCookie();
    if (cookies.length) reply.header('set-cookie',cookies);
    return reply.code(response.status).send(Buffer.from(await response.arrayBuffer()));
  },
});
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
