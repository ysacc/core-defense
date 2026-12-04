import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../app.mjs';

const db = new PGlite();
let app;
const player = 'player';
const other = 'other';
const admin = 'moderator';

before(async () => {
  for (const file of ['001-core.sql', '002-monetization.sql']) {
    await db.exec(await readFile(new URL('../../db/' + file, import.meta.url), 'utf8'));
  }
  await db.exec(await readFile(new URL('./baseline.sql', import.meta.url), 'utf8'));
  const migration = await readFile(new URL('../../db/003-backend.sql', import.meta.url), 'utf8');
  await db.exec(migration);
  await db.exec(migration);
  // PGlite has one underlying connection. Hold its transaction lock until release.
  const pool = {
    query: (...args) => db.query(...args),
    connect: async () => {
      let client;
      const ready = new Promise(resolve => { client = resolve; });
      const completed = db.transaction(async tx => {
        let finish;
        const done = new Promise(resolve => { finish = resolve; });
        let rollback = false;
        client({
          async query(sql, args) {
            if (sql === 'ROLLBACK') { rollback = true; return; }
            if (sql === 'BEGIN' || sql === 'COMMIT') return;
            return tx.query(sql, args);
          },
          release() { finish(); },
        });
        await done;
        if (rollback) await tx.rollback();
      });
      const connection = await ready;
      const query = connection.query;
      connection.query = async (sql, args) => {
        if (sql !== 'COMMIT' && sql !== 'ROLLBACK') return query(sql, args);
        await query(sql, args);
        connection.release();
        await completed;
      };
      return connection;
    },
  };
  await db.query(`WITH admin AS (INSERT INTO profiles(auth_subject) VALUES ($1) RETURNING id)
    INSERT INTO admin_users(profile_id) SELECT id FROM admin`, [admin]);
  app = createApp(pool, async token => {
    if (![player, other, admin].includes(token)) throw new Error('Invalid test token');
    return token;
  });
  if (process.env.TEST_HTTP) await app.listen({ port: 0, host: '127.0.0.1' });
  else await app.ready();
});
after(async () => {
  if (app) await app.close();
  await db.close();
});

async function request(method, path, user, payload) {
  const headers = {};
  if (user) headers.authorization = 'Bearer ' + user;
  if (payload !== undefined) headers['content-type'] = 'application/json';
  if (!process.env.TEST_HTTP) {
    const response = await app.inject({ method, url: path, headers, payload });
    return { status: response.statusCode, data: response.statusCode === 204 ? undefined : response.json() };
  }
  const response = await fetch('http://127.0.0.1:' + app.server.address().port + path, {
    method, headers, body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  return { status: response.status, data: response.status === 204 ? undefined : await response.json() };
}

test('serves catalog and health over HTTP and enforces admin access', async () => {
  assert.deepEqual(await request('GET','/health'), { status: 200, data: { status: 'ok' } });
  assert.equal((await request('GET','/api/games')).data[0].slug, 'snake');
  assert.equal((await request('GET','/api/admin/games')).status, 401);
  assert.equal((await request('GET','/api/admin/games','invalid')).status, 401);
  assert.equal((await request('GET','/api/admin/games',player)).status, 403);
  assert.equal((await request('GET','/api/admin/games',admin)).status, 200);
  assert.equal((await request('GET','/api/me',admin)).data.role, 'admin');
  const game = { title: 'Demo', description: 'Fixture', category: 'arcade', url: '/juegos/demo/', published: false };
  assert.equal((await request('PUT','/api/admin/games/demo',admin,game)).status, 200);
  assert.equal((await request('GET','/api/games/demo')).status, 404);
});

test('isolates private profiles, favorites and versioned saves', async () => {
  assert.equal((await request('PATCH','/api/me',player,{ displayName: ' Jugador ' })).data.display_name, 'Jugador');
  assert.equal((await request('PATCH','/api/me',player,{ displayName: 'Jugador', role: 'admin' })).status, 400);
  assert.equal((await request('GET','/api/me',other)).data.display_name, null);
  const favorite = '/api/me/favorites/snake';
  assert.equal((await request('PUT',favorite,player)).status, 200);
  assert.equal((await request('PUT',favorite,player)).status, 200);
  assert.equal((await request('GET','/api/me/favorites',player)).data.length, 1);
  assert.equal((await request('GET','/api/me/favorites',other)).data.length, 0);
  assert.equal((await request('DELETE',favorite,player)).status, 204);
  const save = '/api/me/progress/snake';
  assert.equal((await request('PUT',save,player,{ state: { level: 2 }, version: 0 })).data.version, 1);
  assert.equal((await request('GET',save,other)).status, 404);
  assert.equal((await request('PUT',save,player,{ state: { level: 1 }, version: 0 })).status, 409);
  assert.equal((await request('PUT',save,player,{ state: { level: 3 }, version: 1 })).data.version, 2);
});

test('moderates scores, validates reward ownership and applies the UTC daily cap', async () => {
  const path = '/api/games/snake/scores';
  const claim = '/api/rewards/verified-score/claim';
  assert.equal((await request('POST',path,player,{ score: 900, verified: true })).status, 400);
  const pending = await request('POST',path,player,{ score: 900 });
  assert.equal(pending.status, 201);
  const scoreId = pending.data.id;
  assert.equal((await request('GET',path)).data.length, 0);
  assert.equal((await request('POST',claim,player,{ scoreId })).status, 404);
  assert.equal((await request('PUT','/api/admin/scores/' + scoreId,player,{ verified: true })).status, 403);
  assert.equal((await request('PUT','/api/admin/scores/' + scoreId,admin,{ verified: true })).status, 200);
  assert.equal((await request('POST',claim,other,{ scoreId })).status, 404);
  const claims = await Promise.all([request('POST',claim,player,{ scoreId }),request('POST',claim,player,{ scoreId })]);
  assert.equal(claims[0].status, 200);
  assert.deepEqual(claims[0], claims[1]);
  assert.equal((await request('GET','/api/me/wallet',player)).data.balance, '25');
  for (const [value, expected] of [[80,200],[1000,200],[200,409]]) {
    const { data } = await request('POST',path,player,{ score: value });
    await request('PUT','/api/admin/scores/' + data.id,admin,{ verified: true });
    assert.equal((await request('POST',claim,player,{ scoreId: data.id })).status, expected);
  }
  const leaderboard = (await request('GET',path)).data;
  assert.equal(leaderboard.length, 1);
  assert.equal(leaderboard[0].score, '1000');
  assert.equal((await request('PUT','/api/admin/rewards/rewarded-nexus',admin,
    { game: null, credits: 1, dailyLimit: 1, enabled: true })).status, 409);
});

test('charges once per virtual item and rolls back purchases with insufficient balance', async () => {
  const purchase = '/api/shop/nexus-pioneer/purchase';
  const rejected = await request('POST',purchase,other);
  assert.equal(rejected.status, 409);
  assert.deepEqual((await request('GET','/api/me/wallet/transactions',other)).data, []);
  assert.deepEqual((await request('GET','/api/me/purchases',other)).data, []);
  const [first, retry] = await Promise.all([request('POST',purchase,player),request('POST',purchase,player)]);
  assert.equal(first.status, 200);
  assert.deepEqual(retry, first);
  const ledger = (await request('GET','/api/me/wallet/transactions',player)).data;
  assert.equal(ledger.filter(entry => entry.amount === '-25').length, 1);
  const { balance } = (await request('GET','/api/me/wallet',player)).data;
  assert.equal(balance, '50');
  assert.equal(ledger.reduce((sum, entry) => sum + BigInt(entry.amount), 0n), BigInt(balance));
});
