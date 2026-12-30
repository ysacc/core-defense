import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../app.mjs';

const db = new PGlite();
let app;
let shrinkMeRequests=0;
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
  await db.exec(await readFile(new URL('../../db/004-portal-experience.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../../db/005-casual-help.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/007-catalog-baseline.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/008-circuito-lunar.sql',import.meta.url),'utf8'));
  const monetizationMigration=await readFile(new URL('../../db/009-monetization-report.sql',import.meta.url),'utf8');
  await db.exec(monetizationMigration);
  await db.exec(monetizationMigration);
  await db.exec(await readFile(new URL('../../db/010-chess-rooms.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/011-multiplayer-games.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/012-multiplayer-lobby.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/013-click-sprint.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/014-nexus-store.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/015-gomoku.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/018-partner-pilot.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/019-district-page-views.sql',import.meta.url),'utf8'));
  const avatars = await readFile(new URL('../../db/020-avatar-collection.sql',import.meta.url),'utf8');
  await db.exec(avatars);
  await db.exec(avatars);
  await db.exec(await readFile(new URL('../../db/021-shrinkme-links.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/022-shrinkme-resources.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/023-pilot-skins.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/024-arcade-costumes.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/025-direct-selection-config.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../db/026-game-traffic.sql',import.meta.url),'utf8'));
  const robloxMigration=await readFile(new URL('../../db/027-roblox.sql',import.meta.url),'utf8');
  await db.exec(robloxMigration);
  await db.exec(robloxMigration);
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
    if (![player, other, admin, 'gomoku-host', 'gomoku-guest', 'siege-host', 'siege-guest', 'daily-mission-player', 'recent-history-fixture', 'pilot-shop-fixture'].includes(token)) throw new Error('Invalid test token');
    return token;
  }, {
    shrinkMeToken:'test-token',
    shrinkMeFetch:async(url,options)=>{
      assert.equal(url.origin,'https://shrinkme.io');
      assert.equal(url.pathname,'/api');
      assert.equal(url.searchParams.get('api'),'test-token');
      assert.equal(url.searchParams.get('url'),'https://manga.nexodistrito.lat/ficha/frecuencia-cero#capitulo');
      assert.equal(options.redirect,'error');
      shrinkMeRequests++;
      return Response.json({status:'success',shortenedUrl:'https://shrinki.cc/fixture'});
    },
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

test('Roblox management is admin only and promotion metrics deduplicate with an impression prerequisite',async()=>{
  assert.equal((await request('GET','/api/roblox/config')).data.length,5);
  assert.equal((await request('GET','/api/admin/roblox')).status,401);
  assert.equal((await request('GET','/api/admin/roblox',player)).status,403);
  const update={published:true,promoted:true,position:1};
  assert.equal((await request('PUT','/api/admin/roblox/roblox-rivals-arena',player,update)).status,403);
  assert.equal((await request('PUT','/api/admin/roblox/roblox-rivals-arena',admin,{...update,position:-1})).status,400);
  assert.equal((await request('PUT','/api/admin/roblox/roblox-rivals-arena',admin,update)).status,200);
  const payload={viewId:'00112233-4455-4677-8899-aabbccddeeff',game:'roblox-rivals-arena',placement:'district-banner',event:'click'};
  assert.equal((await request('POST','/api/roblox/events',null,payload)).status,204);
  assert.deepEqual((await request('GET','/api/admin/roblox-metrics',admin)).data,[]);
  for(let i=0;i<2;i++)await request('POST','/api/roblox/events',null,{...payload,event:'impression'});
  for(let i=0;i<2;i++)await request('POST','/api/roblox/events',null,payload);
  assert.equal((await request('GET','/api/admin/roblox-metrics',player)).status,403);
  const metrics=(await request('GET','/api/admin/roblox-metrics',admin)).data[0];
  assert.equal(metrics.impressions,1);assert.equal(metrics.clicks,1);assert.equal(Number(metrics.ctr_percent),100);
  assert.equal((await request('POST','/api/roblox/events',null,{...payload,game:'untrusted'})).status,400);
  await request('PUT','/api/admin/roblox/roblox-rivals-arena',admin,{...update,published:false});
  await request('POST','/api/roblox/events',null,{...payload,viewId:'10112233-4455-4677-8899-aabbccddeeff',event:'impression'});
  assert.equal((await request('GET','/api/admin/roblox-metrics',admin)).data[0].impressions,1);
  await request('PUT','/api/admin/roblox/roblox-rivals-arena',admin,update);
});

test('serves catalog and health over HTTP and enforces admin access', async () => {
  assert.deepEqual(await request('GET','/health'), { status: 200, data: { status: 'ok' } });
  const catalog=(await request('GET','/api/games')).data;
  assert.ok(catalog.some(game=>game.slug==='snake'));
  assert.ok(catalog.some(game=>game.slug==='circuito-lunar' && game.category==='logica'));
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
  const beforeClaim=Number((await request('GET','/api/me/wallet',player)).data.balance);
  const claims = await Promise.all([request('POST',claim,player,{ scoreId }),request('POST',claim,player,{ scoreId })]);
  assert.equal(claims[0].status, 200);
  assert.deepEqual(claims[0], claims[1]);
  assert.equal((await request('GET','/api/me/wallet',player)).data.balance, String(beforeClaim+25));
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
  const beforePurchase=Number((await request('GET','/api/me/wallet',player)).data.balance);
  const [first, retry] = await Promise.all([request('POST',purchase,player),request('POST',purchase,player)]);
  assert.equal(first.status, 200);
  assert.deepEqual(retry, first);
  const ledger = (await request('GET','/api/me/wallet/transactions',player)).data;
  assert.equal(ledger.filter(entry => entry.amount === '-25').length, 1);
  const { balance } = (await request('GET','/api/me/wallet',player)).data;
  assert.equal(balance, String(beforePurchase-25));
  assert.equal(ledger.reduce((sum, entry) => sum + BigInt(entry.amount), 0n), BigInt(balance));
});

test('tracks only owned sessions, serializes the daily mission and audits admin changes', async () => {
  const id = 'aaaaaaaa-1111-4444-9999-aaaaaaaaaaaa';
  const start = '/api/games/snake/sessions';
  assert.equal((await request('POST',start,null,{id})).status,401);
  const started=await request('POST',start,other,{id});
  assert.equal(started.status,200);
  assert.deepEqual(await request('POST',start,other,{id}),started);
  assert.equal((await request('PUT','/api/me/sessions/'+id,player)).status,404);
  assert.equal((await request('POST','/api/me/daily/claim',other)).status,409);
  await db.query("UPDATE game_sessions SET started_at=now()-interval '12 seconds' WHERE id=$1",[id]);
  const closed=await request('PUT','/api/me/sessions/'+id,other);
  assert.equal(closed.status,200);
  assert.deepEqual(await request('PUT','/api/me/sessions/'+id,other),closed);
  const [a,b]=await Promise.all([request('POST','/api/me/daily/claim',other),request('POST','/api/me/daily/claim',other)]);
  assert.equal(a.status,200);
  assert.deepEqual(a,b);
  assert.deepEqual((await request('GET','/api/me/wallet/totals',other)).data,{earned:'10',spent:'0'});
  assert.equal((await request('GET','/api/me/activity',other)).data.xp,10);
  assert.equal((await request('GET','/api/activity/popular')).data[0].plays,1);
  assert.equal((await request('PUT','/api/me/avatar',other,{avatar:'orbit'})).status,403);
  for(const actor of [undefined,player]) {
    const denied=await request('GET','/api/admin/statistics',actor);
    assert.equal(denied.status,actor?403:401);
  }
  assert.equal((await request('GET','/api/admin/statistics',admin)).data.finishes_30d,1);
  assert.equal((await request('PUT','/api/admin/categories/nuevo',player,{name:'Nuevo'})).status,403);
  assert.equal((await request('PUT','/api/admin/categories/nuevo',admin,{name:'Nuevo'})).status,200);
  const audit=(await request('GET','/api/admin/audit',admin)).data;
  assert.ok(audit.some(entry=>entry.action==='category.update' && entry.target==='nuevo'));
});

test('keeps ads disabled, preserves an admin during role races and rejects unsafe affiliate URLs',async()=>{
  assert.equal((await request('PUT','/api/admin/ads/home-top',admin,{enabled:true})).status,409);
  const updated=await request('PUT','/api/admin/ads/home-top',admin,{provider:'prepared'});
  assert.equal(updated.status,200);
  assert.equal(updated.data.enabled,false);
  for(const url of ['javascript:alert(1)','https://user:password@example.org']){
    assert.equal((await request('POST','/api/admin/affiliates',admin,{title:'Demo',url,published:true})).status,400);
  }
  const affiliate=await request('POST','/api/admin/affiliates',admin,{title:'Demo',url:'https://example.org/',published:false});
  assert.equal(affiliate.status,200);
  assert.deepEqual((await request('GET','/api/partners')).data,[]);
  const actor=(await request('GET','/api/me',player)).data.id;
  const operator=(await request('GET','/api/me',admin)).data.id;
  assert.equal((await request('PUT','/api/admin/players/'+operator+'/role',admin,{admin:false})).status,409);
  assert.equal((await request('PUT','/api/admin/players/'+actor+'/role',admin,{admin:true})).status,200);
  assert.equal((await request('GET','/api/admin/audit',player)).status,200);
  assert.equal((await request('PUT','/api/admin/players/'+actor+'/role',admin,{admin:false})).status,200);
  assert.equal((await request('GET','/api/admin/audit',player)).status,403);
  assert.equal((await request('PUT','/api/admin/players/'+actor+'/role',admin,{admin:true})).status,200);
  const [removePlayer,removeOperator]=await Promise.all([
    request('PUT','/api/admin/players/'+actor+'/role',admin,{admin:false}),
    request('PUT','/api/admin/players/'+operator+'/role',player,{admin:false}),
  ]);
  assert.equal([removePlayer,removeOperator].filter(result=>result.status===200).length,1);
  assert.equal([removePlayer,removeOperator].find(result=>result.status!==200).status,403);
  const remainingAdmins=await db.query('SELECT count(*)::int AS count FROM admin_users');
  assert.equal(remainingAdmins.rows[0].count,1);
  await db.query(`INSERT INTO admin_users(profile_id)
    SELECT id FROM profiles WHERE auth_subject=$1 ON CONFLICT DO NOTHING`,[admin]);
  await db.query(`DELETE FROM admin_users
    WHERE profile_id=(SELECT id FROM profiles WHERE auth_subject=$1)`,[player]);
});

test('matches only consented new visitors to newly initialized profiles',async()=>{
  const id='aaaaaaaa-2222-4444-9999-aaaaaaaaaaaa';
  assert.equal((await request('POST','/api/activity/visit',null,{id})).status,200);
  assert.equal((await request('POST','/api/activity/visit',null,{id})).status,200);
  assert.equal((await request('POST','/api/me/activity/conversion',player,{id})).status,200);
  const stats=(await request('GET','/api/admin/statistics',admin)).data;
  assert.equal(stats.visitors_30d,1);
  assert.equal(stats.conversions_30d,0);
});

test('limits parallel score submissions per profile', async () => {
  const path='/api/games/snake/scores';
  const results=await Promise.all(Array.from({length:9},(_,i)=>request('POST',path,other,{score:i})));
  assert.equal(results.filter(result=>result.status===201).length,8);
  assert.deepEqual(results.find(result=>result.status===429).data,{error:'score_limit'});
});

test('reports only mature UTC retention cohorts with exact-day returns',async()=>{
  const profile=(await request('GET','/api/me','player')).data.id;
  await db.query(`INSERT INTO game_sessions(profile_id,game_slug,started_at)
    SELECT $1,'snake',((now() AT TIME ZONE 'UTC')::date-offset_days)::timestamp AT TIME ZONE 'UTC'
    FROM (VALUES(9),(8),(2)) dates(offset_days)`,[profile]);
  assert.equal((await request('GET','/api/admin/retention','player')).status,403);
  const result=await request('GET','/api/admin/retention',admin);
  assert.equal(result.status,200);
  assert.deepEqual(result.data.map(({days,players,returned})=>({days,players,returned})),
    [{days:1,players:1,returned:1},{days:7,players:1,returned:1}]);
});

test('catalog measurement deduplicates loads and reports them only to admins',async()=>{
  const visit={id:'aaaaaaaa-2222-4444-9999-aaaaaaaaaaaa',catalogViewId:'bbbbbbbb-2222-4444-9999-aaaaaaaaaaaa'};
  const path='/api/activity/visit';
  for(const result of await Promise.all([request('POST',path,null,visit),request('POST',path,null,visit)])){
    assert.equal(result.status,200);
  }
  assert.equal((await request('POST',path,null,{...visit,catalogViewId:'invalid'})).status,400);
  assert.equal((await request('POST',path,null,{id:visit.id})).status,200);
  const report='/api/admin/catalog-traffic';
  assert.equal((await request('GET',report,null)).status,401);
  assert.equal((await request('GET',report,player)).status,403);
  const {status,data}=await request('GET',report,admin);
  assert.equal(status,200);
  assert.equal(data.length,1);
  assert.match(data[0].day,/^\d{4}-\d\d-\d\d$/);
  assert.equal(data[0].catalog_views,1);
});


test('stores daily financial reports once per date and keeps reporting private',async()=>{
  const day=new Date().toISOString().slice(0,10);
  const url='/api/admin/monetization-reports/'+day;
  const report={revenue_cents:1200,cost_cents:500,ad_impressions:3000};
  assert.deepEqual((await request('GET','/api/ads/display')).data,{placement:null});
  assert.equal((await request('GET','/api/admin/monetization')).status,401);
  assert.equal((await request('GET','/api/admin/monetization',player)).status,403);
  assert.equal((await request('PUT',url,player,report)).status,403);
  assert.equal((await request('PUT','/api/admin/monetization-reports/2020-02-30',admin,report)).status,400);
  assert.equal((await request('PUT',url,admin,{...report,ad_impressions:0})).status,400);
  assert.equal((await request('PUT',url,admin,{...report,cost_cents:-1})).status,400);
  assert.equal((await request('PUT',url,admin,report)).status,200);
  report.revenue_cents=1500;
  assert.equal((await request('PUT',url,admin,report)).status,200);
  const reports=await request('GET','/api/admin/monetization-reports',admin);
  assert.deepEqual(reports.data,[{day,...report}]);
  const dashboard=await request('GET','/api/admin/monetization',admin);
  assert.equal(dashboard.status,200);
  assert.equal(dashboard.data.display_ready,false);
  assert.equal(dashboard.data.totals.reported_days,1);
  assert.equal(dashboard.data.totals.revenue_cents,'1500');
  assert.equal(dashboard.data.totals.ad_impressions,'3000');
});


test('private chess rooms enforce membership, turns, move legality and concurrent versioning',async()=>{
  assert.equal((await request('POST','/api/chess/rooms')).status,401);
  const created=await request('POST','/api/chess/rooms',player);
  assert.equal(created.status,200);
  const path='/api/chess/rooms/'+created.data.id;
  assert.equal(created.data.ready,false);
  const action={version:0,move:[6,4,4,4]};
  assert.equal((await request('GET',path,other)).status,404);
  assert.equal((await request('PUT',path+'/move',player,action)).status,409);
  assert.equal((await request('POST',path+'/join',other)).status,404);
  const joined=await request('POST','/api/chess/rooms/invite/'+created.data.invite,other);
  assert.equal(joined.data.side,'b');
  assert.equal(joined.data.ready,true);
  assert.equal((await request('POST','/api/chess/rooms/invite/'+created.data.invite,admin)).status,409);
  assert.equal((await request('PUT',path+'/move',other,action)).status,409);
  assert.equal((await request('PUT',path+'/move',player,{...action,move:[6,4,3,4]})).status,400);
  const attempts=await Promise.all([request('PUT',path+'/move',player,action),request('PUT',path+'/move',player,action)]);
  assert.deepEqual(attempts.map(result=>result.status).sort(),[200,409]);
  const synced=(await request('GET',path,other)).data;
  assert.equal(synced.version,1);
  assert.equal(synced.turn,'b');
  assert.equal(synced.board[4][4],'wp');
});

test('each multiplayer room enforces its own rules and cannot be joined through another game',async()=>{
  for(const game of ['ajedrez-clasico','tres-en-raya','cuatro-en-linea']){
    const base='/api/multiplayer/'+game+'/rooms';
    const {status,data}=await request('POST',base,other);
    assert.equal(status,200);
    const path=base+'/'+data.id;
    assert.equal((await request('POST','/api/chess/rooms/'+data.id+'/join',player)).status,404);
    assert.equal((await request('POST',base+'/invite/'+data.invite,player)).data.ready,true);
    const move=game==='ajedrez-clasico'?[6,4,4,4]:[0,0];
    const played=await request('PUT',path+'/move',other,{version:0,move});
    assert.equal(played.status,200);
    assert.equal(played.data.turn,'b');
    assert.equal(game==='ajedrez-clasico'?played.data.board[4][4]:played.data.board[game==='cuatro-en-linea'?5:0][0],game==='ajedrez-clasico'?'wp':'w');
  }
});

test('the lobby lists waiting rooms only and resolves private invitations without exposing room IDs',async()=>{
  const base='/api/multiplayer/cuatro-en-linea/rooms';
  const priv=(await request('POST',base,admin)).data;
  assert.match(priv.invite,/^[A-Za-z0-9_-]{12}$/);
  assert.deepEqual((await request('GET','/api/multiplayer/invites/'+priv.invite)).data,{game:'cuatro-en-linea'});
  const pub=(await request('POST',base+'/public',admin)).data;
  assert.equal(pub.invite,null);
  const listed=(await request('GET',base)).data;
  assert.deepEqual(listed.map(room=>room.id),[pub.id]);
  assert.equal((await request('POST',base+'/'+pub.id+'/join',player)).data.ready,true);
  assert.deepEqual((await request('GET',base)).data,[]);
});

test('the daily challenge validates the date and answers and credits the wallet exactly once',async()=>{
  const {dailyQuestions}=await import('../../desafio/questions.mjs');
  const {day}=(await request('GET','/api/me/daily',player)).data;
  const answers=dailyQuestions(day).map(item=>item.answer);
  const endpoint='/api/me/daily/challenge';
  assert.equal((await request('POST',endpoint,null,{day,answers})).status,401);
  assert.equal((await request('POST',endpoint,player,{day:'2000-01-01',answers})).status,409);
  const incorrect=[answers[0]+1,...answers.slice(1)];
  assert.equal((await request('POST',endpoint,player,{day,answers:incorrect})).status,400);
  const balance=Number((await request('GET','/api/me/wallet',player)).data.balance);
  const results=await Promise.all([
    request('POST',endpoint,player,{day,answers}),
    request('POST',endpoint,player,{day,answers}),
  ]);
  assert.deepEqual(results.map(result=>result.status),[200,200]);
  assert.deepEqual(results.map(result=>result.data.credited).sort((a,b)=>a-b),[0,10]);
  assert.equal(results[0].data.transaction_id,results[1].data.transaction_id);
  assert.equal(Number(results[0].data.balance),balance+10);
  assert.equal(Number((await request('GET','/api/me/wallet',player)).data.balance),balance+10);
  const history=(await request('GET','/api/me/wallet/transactions',player)).data;
  const rewards=history.filter(entry=>entry.id===results[0].data.transaction_id);
  assert.equal(rewards.length,1);
  assert.equal(rewards[0].amount,'10');
  assert.equal(rewards[0].reason,'mission:daily-challenge');
  assert.equal((await request('POST','/api/me/daily/claim',player)).data.transaction_id,results[0].data.transaction_id);
});

test('the store protects paid cosmetics and leaves the ad-free pass unavailable while ads are off',async()=>{
  const store=(await request('GET','/api/shop')).data;
  assert.equal(store.find(item=>item.slug==='adfree-display').available,false);
  const profile=(await request('GET','/api/me',admin)).data;
  await db.query(`INSERT INTO wallets(profile_id,balance) VALUES($1,80)
    ON CONFLICT(profile_id) DO UPDATE SET balance=80`,[profile.id]);
  assert.equal((await request('PUT','/api/me/appearance',admin,{chessSkin:'ember'})).status,403);
  assert.equal((await request('PUT','/api/me/avatar',admin,{avatar:'comet'})).status,403);
  assert.equal((await request('POST','/api/shop/adfree-display/purchase',admin)).status,409);
  const first=await request('POST','/api/shop/skin-chess-ember/purchase',admin);
  assert.equal(first.status,200);
  assert.deepEqual(await request('POST','/api/shop/skin-chess-ember/purchase',admin),first);
  assert.equal((await request('GET','/api/me/wallet',admin)).data.balance,'25');
  assert.equal((await request('PUT','/api/me/appearance',admin,{chessSkin:'ember'})).data.chess_skin,'ember');
  assert.equal((await request('GET','/api/me',admin)).data.chess_skin,'ember');
  assert.equal((await request('GET','/api/me',admin)).data.ad_free,false);
  assert.equal(store.filter(item=>item.kind==='avatar' && item.slug.startsWith('avatar-')).length,22);
  assert.equal((await request('PUT','/api/me/avatar',admin,{avatar:'pulse'})).status,403);
  assert.equal((await request('POST','/api/shop/avatar-pulse/purchase',admin)).status,200);
  assert.equal((await request('PUT','/api/me/avatar',admin,{avatar:'pulse'})).data.avatar,'pulse');
});

test('automatic record submissions keep a single score and expose it only after verification',async()=>{
  const path='/api/games/click-sprint/scores';
  const body={score:42,bestOnly:true};
  const submitted=await request('POST',path,player,body);
  assert.equal(submitted.status,201);
  assert.equal(submitted.data.verified,false);
  assert.deepEqual(await request('POST',path,player,body),submitted);
  assert.deepEqual(await request('POST',path,player,{...body,score:35}),submitted);
  assert.deepEqual((await request('GET',path)).data,[]);
});

test('Gomoku synchronizes a five-stone win for two authenticated players', async () => {
  const base = '/api/multiplayer/gomoku/rooms';
  const host = 'gomoku-host';
  const guest = 'gomoku-guest';
  const created = await request('POST', base, host);
  assert.equal(created.status, 200);
  const path = base + '/' + created.data.id;
  assert.equal((await request('POST', base + '/invite/' + created.data.invite, guest)).data.ready, true);
  for (let version = 0; version < 9; version++) {
    const isHost = version % 2 === 0;
    const action = {version, move: [isHost ? 12 : 11, 8 + Math.floor(version / 2)]};
    assert.equal((await request('PUT', path + '/move', isHost ? guest : host, action)).status, 409);
    const result = await request('PUT', path + '/move', isHost ? host : guest, action);
    assert.equal(result.status, 200);
    assert.equal(result.data.result, version === 8 ? 'w' : null);
  }
  const {data} = await request('GET', path, guest);
  assert.equal(data.version, 9);
  assert.equal(data.result, 'w');
  assert.equal((await request('PUT', path + '/move', guest, {version: 9, move: [9, 9]})).status, 400);
});

test('Zombie Siege shares host snapshots and consumes guest commands once', async () => {
  const host = 'siege-host';
  const guest = 'siege-guest';
  const base = '/api/multiplayer/zombie-siege/rooms';
  const created = await request('POST',base+'/public',host);
  assert.equal(created.status,200);
  const path = base+'/'+created.data.id;
  assert.equal((await request('GET',base)).data.some(room=>room.id===created.data.id),true);
  assert.equal((await request('POST',path+'/join',guest)).data.ready,true);
  const players = Array.from({length:3},()=>({hp:100,coins:100,score:0,alive:true,towers:[],enemies:[]}));
  const snapshot = {wave:1,phase:'prep',paused:false,players};
  const command = {action:'build',slot:19,type:0};
  assert.equal((await request('PUT',path+'/snapshot',guest,{snapshot,acknowledged:[]})).status,403);
  assert.equal((await request('GET',path,admin)).status,404);
  assert.equal((await request('PUT',path+'/snapshot',host,{snapshot,acknowledged:[]})).status,200);
  assert.equal((await request('POST',path+'/command',guest,{...command,slot:1})).status,409);
  assert.equal((await request('POST',path+'/command',guest,command)).status,200);
  const queued = await request('GET',path,host);
  assert.equal(queued.data.commands.length,1);
  assert.deepEqual((await request('GET',path,guest)).data.commands,[]);
  await db.query(`UPDATE chess_rooms SET board=jsonb_set(board,'{updatedAt}','0') WHERE id=$1`,[created.data.id]);
  snapshot.phase='fight';
  players[1].coins=90;
  players[1].towers.push({slot:19,type:0});
  assert.equal((await request('PUT',path+'/snapshot',host,{
    snapshot,acknowledged:[queued.data.commands[0].id],
  })).status,200);
  const synchronized = (await request('GET',path,guest)).data;
  assert.deepEqual(synchronized.board,[snapshot]);
  assert.deepEqual((await request('GET',path,host)).data.commands,[]);
});

test('partner pilot stores consented-client launch stages once and restricts reporting to admins',async()=>{
  const id='1573f12a-ad43-423a-b77b-df69c772c456';
  const path='/api/activity/partner-game';
  const event={id,provider:'playgama',game:'fixture',stage:'request'};
  assert.equal((await request('POST',path,undefined,event)).status,401);
  for(let retry=0;retry<2;retry++)assert.equal((await request('POST',path,player,event)).status,200);
  assert.equal((await request('POST',path,other,{...event,stage:'frame-load'})).status,404);
  assert.equal((await request('POST',path,player,{...event,stage:'early-exit'})).status,200);
  assert.equal((await request('POST',path,player,{...event,stage:'frame-load'})).status,200);
  assert.equal((await request('GET','/api/admin/partner-traffic',player)).status,403);
  assert.deepEqual((await request('GET','/api/admin/partner-traffic',admin)).data,[{
    provider:'playgama',game_slug:'fixture',launch_requests:1,frames_loaded:0,exits_before_load:1,
  }]);
});

test('counts aggregate NexoDistrito loads and restricts the daily report', async()=>{
  const url='/api/activity/district-view';
  assert.equal((await app.inject({method:'POST',url})).statusCode,403);
  assert.equal((await app.inject({method:'POST',url,headers:{origin:'https://nexodistrito.lat','sec-fetch-site':'cross-site'}})).statusCode,403);
  for(const _ of [1,2]){
    assert.equal((await app.inject({method:'POST',url,headers:{origin:'https://nexodistrito.lat','sec-fetch-site':'same-origin'}})).statusCode,204);
  }
  const report='/api/admin/district-traffic';
  assert.equal((await request('GET',report,player)).status,403);
  const {data,status}=await request('GET',report,admin);
  assert.equal(status,200);
  assert.equal(data[0].district_views,'2');
  assert.deepEqual(Object.keys(data[0]).sort(),['day','district_views']);
});

test('the daily board credits a newly verified mission once under repeated moderation',async()=>{
  const visitor = await request('GET','/api/daily/missions');
  assert.equal(visitor.status,200);
  assert.equal(visitor.data.missions.length,3);
  for (const mission of visitor.data.missions) {
    await db.query(`INSERT INTO games(slug,title,description,category,url,published)
      VALUES($1,$2,$2,'arcade',$3,true) ON CONFLICT(slug) DO NOTHING`,[mission.game,mission.title,mission.playPath]);
  }
  const profile = (await request('GET','/api/me','daily-mission-player')).data.id;
  const mission = visitor.data.missions[0];
  const {rows:[score]} = await db.query(
    'INSERT INTO leaderboards(game_slug,profile_id,score) VALUES($1,$2,$3) RETURNING id::text',
    [mission.game,profile,mission.score]);
  const before = await request('GET','/api/me/daily/missions','daily-mission-player');
  assert.equal(before.data.missions[0].credited,false);
  const endpoint = '/api/admin/scores/' + score.id;
  const results = await Promise.all([
    request('PUT',endpoint,admin,{verified:true}),
    request('PUT',endpoint,admin,{verified:true}),
  ]);
  assert.deepEqual(results.map(result=>result.status),[200,200]);
  const after = await request('GET','/api/me/daily/missions','daily-mission-player');
  assert.equal(after.data.missions[0].credited,true);
  const history = await request('GET','/api/me/wallet/transactions','daily-mission-player');
  assert.equal(history.data.length,1);
  assert.equal(Number(history.data[0].amount),mission.credits);
  const rest = [];
  for (const next of visitor.data.missions.slice(1)) {
    const {rows:[item]} = await db.query(
      'INSERT INTO leaderboards(game_slug,profile_id,score) VALUES($1,$2,$3) RETURNING id::text',
      [next.game,profile,next.score]);
    rest.push('/api/admin/scores/' + item.id);
  }
  const awarded = await Promise.all([...rest,rest[1]].map(url=>request('PUT',url,admin,{verified:true})));
  assert.deepEqual(awarded.map(item=>item.status),[200,200,200]);
  const complete = await request('GET','/api/me/daily/missions','daily-mission-player');
  assert.deepEqual(complete.data.bonus,{credits:12,total:3,completed:3,credited:true});
  const ledger = (await request('GET','/api/me/wallet/transactions','daily-mission-player')).data;
  assert.equal(ledger.length,4);
  assert.equal(ledger.filter(row=>row.reason.startsWith('mission:daily-board:')).length,1);
});

test('only admins can shorten listed originals and concurrent requests reuse the stored link',async()=>{
  assert.equal((await request('GET','/api/admin/shrinkme',player)).status,403);
  assert.equal((await request('POST','/api/admin/shrinkme/frecuencia-cero-manga',player)).status,403);
  assert.equal((await request('POST','/api/admin/shrinkme/not-listed',admin)).status,404);
  const list = await request('GET','/api/admin/shrinkme',admin);
  assert.equal(list.status,200);
  assert.equal(list.data.resources.find(item=>item.slug==='frecuencia-cero-mp4').shortUrl,'https://shrinki.cc/GnDXIma');
  const path = '/api/admin/shrinkme/frecuencia-cero-manga';
  const results = await Promise.all([request('POST',path,admin),request('POST',path,admin)]);
  assert.ok(results.every(result=>result.status===200 && result.data.shortUrl==='https://shrinki.cc/fixture'));
  assert.equal(shrinkMeRequests,1);
});

test('admin imports own and authorized third-party URLs without shortening or duplicating on import',async()=>{
  const endpoint='/api/admin/shrinkme/resources';
  const own={title:'Guía propia',destination:'https://nexodistrito.lat/acerca/',edition:'other',ownership:'own',authorized:false};
  assert.equal((await request('POST',endpoint,player,own)).status,403);
  assert.equal((await request('POST',endpoint,admin,{...own,destination:'https://127.0.0.1/'})).status,400);
  const third={title:'Edición oficial',destination:'https://mangaplus.shueisha.co.jp/titles/100020',edition:'manga',ownership:'third-party',authorized:false};
  assert.equal((await request('POST',endpoint,admin,third)).status,400);
  const [a,b]=await Promise.all([request('POST',endpoint,admin,own),request('POST',endpoint,admin,own)]);
  assert.equal(a.status,200);
  assert.deepEqual(a.data,b.data);
  assert.equal(a.data.shortUrl,null);
  const authorized=await request('POST',endpoint,admin,{...third,authorized:true});
  assert.equal(authorized.status,200);
  assert.equal(authorized.data.ownership,'third-party');
  const {data:{resources}}=await request('GET','/api/admin/shrinkme',admin);
  assert.equal(resources.filter(item=>item.slug===a.data.slug).length,1);
});

test('recent account activity selects the last record per game before applying any display filters', async () => {
  const subject='recent-history-fixture';
  await request('GET','/api/me',subject);
  const {rows:[profile]}=await db.query('SELECT id FROM profiles WHERE auth_subject=$1',[subject]);
  for (const [game,hours,score,closed] of [['click-sprint',1,15,false],['click-sprint',2,300,true],['snake',73,42,true]]) {
    await db.query(`INSERT INTO game_sessions(profile_id,game_slug,started_at,ended_at)
      VALUES($1,$2,now()-($3::int*interval '1 hour'),
      CASE WHEN $4::boolean THEN now()-($3::int*interval '1 hour')+interval '1 minute' END)`,[profile.id,game,hours,closed]);
    await db.query(`INSERT INTO leaderboards(profile_id,game_slug,score,created_at,verified)
      VALUES($1,$2,$3,now()-($4::int*interval '1 hour'),$5)`,[profile.id,game,score,hours,closed]);
  }
  const sessions=await request('GET','/api/me/sessions?view=recent-games',subject);
  assert.deepEqual(sessions.data.map(row=>[row.game_slug,Boolean(row.ended_at)]),[['click-sprint',false]]);
  const scores=await request('GET','/api/me/scores?view=recent-games',subject);
  assert.deepEqual(scores.data.map(row=>[row.game_slug,row.score,row.verified]),[['click-sprint','15',false]]);
  assert.equal((await request('GET','/api/me/scores',subject)).data.length,3);
  assert.equal((await request('GET','/api/me/sessions?view=recent-games')).status,401);
});

test('pilot suits reuse the wallet, require ownership and persist separately from the emblem', async()=>{
  const user='pilot-shop-fixture';
  const account=await request('GET','/api/me',user);
  assert.equal(account.data.pilot_skin,'cadete');
  assert.equal((await request('PUT','/api/me/pilot',user,{skin:'neon'})).status,403);
  assert.equal((await request('PUT','/api/me/pilot',user,{skin:'unknown'})).status,400);
  const products=(await request('GET','/api/shop')).data.filter(row=>row.slug.startsWith('pilot-'));
  assert.equal(products.length,14);
  await db.query('INSERT INTO wallets(profile_id,balance) VALUES($1,50)',[account.data.id]);
  const buy=()=>request('POST','/api/shop/pilot-neon/purchase',user);
  const [first,second]=await Promise.all([buy(),buy()]);
  assert.equal(first.data.transaction_id,second.data.transaction_id);
  assert.equal((await request('GET','/api/me/wallet',user)).data.balance,'30');
  assert.equal((await request('PUT','/api/me/pilot',user,{skin:'neon'})).data.pilot_skin,'neon');
  const equipped=(await request('GET','/api/me',user)).data;
  assert.equal(equipped.pilot_skin,'neon');
  assert.equal(equipped.avatar,account.data.avatar);
  assert.equal((await request('PUT','/api/me/pilot',user,{skin:'cadete'})).data.pilot_skin,'cadete');
  assert.equal((await request('POST','/api/shop/pilot-fontanero/purchase',user)).status,200);
  assert.equal((await request('PUT','/api/me/pilot',user,{skin:'fontanero'})).data.pilot_skin,'fontanero');
});

test('direct selection configuration is public read-only; validated updates are admin only',async()=>{
 const publicUrl='/api/ads/direct-selection-config',adminUrl='/api/admin/direct-selection-config';
 const initial={enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:15};
 const update={enabled:true,monetagWeight:85,adsterraWeight:15,cooldownMinutes:0};
 assert.equal((await request('GET',adminUrl)).status,401);
 assert.equal((await request('PUT',adminUrl,player,update)).status,403);
 assert.equal((await request('PUT',adminUrl,admin,{...update,adsterraWeight:16})).status,400);
 assert.equal((await request('PUT',adminUrl,admin,{...update,cooldownMinutes:-1})).status,400);
 assert.equal((await request('GET',publicUrl)).status,200);
 assert.equal((await request('PUT',adminUrl,admin,update)).status,200);
 const allowed=await app.inject({method:'GET',url:publicUrl,headers:{origin:'https://anime.nexodistrito.lat'}});
 assert.deepEqual(allowed.json(),update);
 assert.equal(allowed.headers['access-control-allow-origin'],'https://anime.nexodistrito.lat');
 const denied=await app.inject({method:'GET',url:publicUrl,headers:{origin:'https://example.com'}});
 assert.equal(denied.headers['access-control-allow-origin'],undefined);
 assert.equal((await request('PUT',adminUrl,admin,initial)).status,200);
});

test('anonymous game traffic deduplicates page and frame stages and protects admin aggregation',async()=>{
 const url='/api/activity/game-traffic', report='/api/admin/game-traffic';
 const body={id:'ddccbb00-1234-1234-1234-123456789012',provider:'playgama',game:'fixture',stage:'view'};
 const headers={origin:'https://games.nexodistrito.lat','sec-fetch-site':'same-origin'};
 const send=(payload,h=headers)=>app.inject({method:'POST',url,payload,headers:h});
 assert.equal((await send(body,{})).statusCode,403);
 assert.equal((await send(body,{...headers,'sec-gpc':'1'})).statusCode,403);
 assert.equal((await send({...body,stage:'frame-request'})).statusCode,404);
 assert.equal((await send(body)).statusCode,204);
 assert.equal((await send(body)).statusCode,204);
 assert.equal((await send({...body,stage:'frame-load'})).statusCode,204);
 assert.equal((await send({...body,stage:'frame-request'})).statusCode,204);
 assert.equal((await send({...body,stage:'frame-request'})).statusCode,204);
 assert.equal((await send({...body,stage:'frame-load'})).statusCode,204);
 assert.equal((await send({...body,stage:'frame-load'})).statusCode,204);
 assert.equal((await send({...body,stage:'load-click'})).statusCode,204);
 assert.equal((await send({...body,stage:'load-click'})).statusCode,204);
 assert.equal((await request('GET',report)).status,401);
 assert.equal((await request('GET',report,player)).status,403);
 const actual=(await request('GET',report,admin));
 assert.equal(actual.status,200);
 const game=actual.data.games.find(r=>r.provider==='playgama'&&r.game_slug==='fixture');
 assert.deepEqual([game.page_views,game.frame_requests,game.frames_loaded,game.load_clicks,game.starts],[1,1,1,1,null]);
 assert.ok(actual.data.games.some(r=>r.provider==='nexo'));
 assert.ok(actual.data.first_observed_at);
 assert.equal((await send({...body,provider:'nexo',game:'overdrive',stage:'frame-load'})).statusCode,400);
});

