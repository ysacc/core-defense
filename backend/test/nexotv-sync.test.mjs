import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { syncNexoTv } from '../nexotv-sync.mjs';

test('NexoTV imports the channel feed once and preserves moderation on later runs', async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL('../../db/20261224-nexotv.sql', import.meta.url), 'utf8'));
    const pool = { connect: async () => ({
      query: async (...args) => {
        const result = await db.query(...args);
        return { ...result, rowCount: result.affectedRows };
      },
      release() {},
    }) };
    const feed = `<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
      <entry><title>Shami &amp; Minecraft</title><yt:videoId>KUkTzGk547I</yt:videoId>
      <yt:channelId>UCU4TRz5_x-tiqEHRpwAVrVQ</yt:channelId>
      <published>2026-12-24T16:03:38Z</published></entry>
      <entry><title>Otro canal</title><yt:videoId>12345678901</yt:videoId>
      <yt:channelId>UCother</yt:channelId><published>2026-12-24T16:03:38Z</published></entry>
    </feed>`;
    const fetchFeed = async () => new Response(feed);
    assert.deepEqual(await syncNexoTv(pool, fetchFeed), { checked: 1, inserted: 1 });
    await db.query('UPDATE nexotv_videos SET published=false, featured=true, position=7');
    assert.deepEqual(await syncNexoTv(pool, fetchFeed), { checked: 1, inserted: 0 });
    assert.deepEqual((await db.query('SELECT title,published,featured,position FROM nexotv_videos')).rows,
      [{ title: 'Shami & Minecraft', published: false, featured: true, position: 7 }]);
    await assert.rejects(syncNexoTv(pool, async () => new Response('', { status: 503 })));
  } finally {
    await db.close();
  }
});
