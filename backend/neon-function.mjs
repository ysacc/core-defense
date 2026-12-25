import pg from 'pg';
import { parseTriggerDelivery } from '@neon/functions/triggers';
import { syncNexoTv } from './nexotv-sync.mjs';
import {identityProxy} from './identity-proxy.mjs';
import { createApp } from './app.mjs';
import {adsterraConfig,displayConfig} from './monetization.mjs';
import { neonVerifier } from './auth.mjs';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
});
pool.on('error', () => console.error('Database pool connection lost'));

const authUrl = process.env.NEON_AUTH_BASE_URL;
if (!authUrl || !pool.options.connectionString) throw new Error('Neon Auth and Postgres are required');
const app = createApp(pool, neonVerifier(authUrl), { origin: process.env.APP_ORIGIN, adsensePublisher:displayConfig(process.env), adsterra:adsterraConfig(process.env), shrinkMeToken:process.env.SHRINKME_API_TOKEN?.trim(), adsterraApiKey:process.env.ADSTERRA_API_KEY?.trim() });

const forwardIdentity=identityProxy(authUrl,process.env.APP_ORIGIN || 'https://games.nexodistrito.lat');

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/internal/nexotv/sync' && request.method === 'POST') {
      const delivery = await parseTriggerDelivery(request);
      if (!delivery.ok || delivery.invocation.trigger.type !== 'schedule' ||
          delivery.invocation.trigger.name !== 'nexotv-youtube-sync') {
        return Response.json({ error: 'invalid_trigger' }, { status: 401 });
      }
      try {
        return Response.json(await syncNexoTv(pool));
      } catch {
        console.error('NexoTV YouTube synchronization failed');
        return Response.json({ error: 'sync_failed' }, { status: 502 });
      }
    }
    const headers = Object.fromEntries(request.headers);
    delete headers['transfer-encoding'];
    delete headers['content-length'];
    let payload;
    if (request.body) {
      const reader = request.body.getReader();
      const chunks = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 32768) {
          await reader.cancel();
          return Response.json({ error: 'body_too_large' }, { status: 413 });
        }
        chunks.push(value);
      }
      payload = Buffer.concat(chunks, size);
    }
    if(url.pathname.startsWith('/identity/'))return forwardIdentity(request,payload);
    const result = await app.inject({ method: request.method, url: url.pathname + url.search, headers, payload });
    const responseHeaders = new Headers();
    for (const [key, value] of Object.entries(result.headers)) {
      if (value !== undefined) responseHeaders.set(key, String(value));
    }
    const empty = request.method === 'HEAD' || [204, 304].includes(result.statusCode);
    return new Response(empty ? null : result.rawPayload, { status: result.statusCode, headers: responseHeaders });
  },
};
