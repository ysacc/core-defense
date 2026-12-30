import { installAdsterraReports } from './adsterra-reports.mjs';
import { installShrinkMe } from './shrinkme.mjs';
import { dailyBoard, awardDailyScore } from './daily-missions.mjs';
import Fastify from 'fastify';
import { validDisplayPlacement } from './monetization.mjs';
import { installChessRooms } from './chess-rooms.mjs';
import { installExperience } from './experience.mjs';
import { installRoblox } from './roblox.mjs';
import { one, rows, transaction } from './db.mjs';

const slug = { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', maxLength: 80 };
const scoreId = { type: 'string', pattern: '^[1-9][0-9]{0,18}$' };
const boolean = { type: 'boolean' };
const text = maxLength => ({ type: 'string', minLength: 1, maxLength, pattern: '\\S' });
const integer = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const object = (properties, required = Object.keys(properties)) => ({
  type: 'object', additionalProperties: false, properties, required,
});

function fail(statusCode, message) {
  throw Object.assign(new Error(message), { statusCode });
}

async function activeGame(db, game) {
  if (!await one(db, 'SELECT slug FROM games WHERE slug=$1 AND published', [game])) {
    fail(404, 'game_not_found');
  }
}

async function moveCredits(db, profile, amount, reason) {
  const wallet = await one(db, `UPDATE wallets SET balance=balance+$2::bigint, updated_at=now()
    WHERE profile_id=$1 AND balance+$2::bigint >= 0 RETURNING balance::text`, [profile, amount]);
  if (!wallet) fail(409, 'insufficient_credits');
  const entry = await one(db, `INSERT INTO wallet_transactions(profile_id,amount,reason)
    VALUES ($1,$2,$3) RETURNING id,amount::text,reason,created_at`, [profile, amount, reason]);
  return entry;
}

export function createApp(pool, verify, { origin, adsensePublisher = null, adsterra = null, shrinkMeToken = null, shrinkMeFetch = fetch, adsterraApiKey = null, adsterraReportFetch = fetch } = {}) {
  const app = Fastify({
    bodyLimit: 32768,
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });
  app.setErrorHandler(async (error, request, reply) => {
    const status = error.validation ? 400
      : ['23503','23505'].includes(error.code) ? 409
        : error.code === '22003' ? 400 : error.statusCode ?? 500;
    if (status >= 500) {
      const route = request.routeOptions.url ?? 'unknown';
      const code = /^[A-Z0-9_]{1,50}$/.test(error.code ?? '') ? error.code : 'SERVER_ERROR';
      try { await pool.query('INSERT INTO application_errors(route,code) VALUES($1,$2)',[route,code]); } catch {}
    }
    reply.code(status).send({ error: status >= 500 ? 'service_error'
      : error.validation ? 'invalid_input'
        : error.code === '23503' ? 'invalid_reference'
          : error.code === '23505' ? 'already_exists'
          : error.code === '22003' ? 'invalid_input' : error.message });
  });
  app.addHook('onRequest', async (req, reply) => {
    reply.header('cache-control', 'no-store');
    reply.header('vary', 'Origin');
    if (origin && req.headers.origin === origin) {
      reply.header('access-control-allow-origin', origin);
      reply.header('access-control-allow-methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
      reply.header('access-control-allow-headers', 'authorization,content-type');
    }
    if (req.method==='GET' && req.url.split('?')[0].replace(/\/$/,'')==='/api/ads/direct-selection-config' &&
        ['https://nexodistrito.lat','https://games.nexodistrito.lat','https://anime.nexodistrito.lat','https://manga.nexodistrito.lat','https://news.nexodistrito.lat','https://wikigames.nexodistrito.lat'].includes(req.headers.origin)) {
      reply.header('access-control-allow-origin', req.headers.origin);
    }
    if (req.method === 'OPTIONS') return reply.code(204).send();
  });
  app.options('/*', async (req, reply) => reply.code(204).send());

  async function authenticate(req) {
    const token = /^Bearer ([\w.-]+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) fail(401, 'authentication_required');
    try {
      req.subject = await verify(token);
    } catch (error) {
      if (['ERR_JWKS_TIMEOUT', 'ERR_JWKS_FETCH_FAILED'].includes(error.code) ||
          error instanceof TypeError) fail(503, 'identity_provider_unavailable');
      fail(401, 'invalid_token');
    }
    let profile = await one(pool, 'SELECT id FROM profiles WHERE auth_subject=$1', [req.subject]);
    if (!profile) {
      await pool.query('INSERT INTO profiles(auth_subject) VALUES ($1) ON CONFLICT DO NOTHING', [req.subject]);
      profile = await one(pool, 'SELECT id FROM profiles WHERE auth_subject=$1', [req.subject]);
    }
    req.profile = profile.id;
  }

  async function admin(req) {
    await authenticate(req);
    if (!await one(pool, 'SELECT 1 FROM admin_users WHERE profile_id=$1', [req.profile])) {
      fail(403, 'admin_required');
    }
  }

  async function lockWallet(db, profile) {
    await db.query('INSERT INTO wallets(profile_id) VALUES ($1) ON CONFLICT DO NOTHING', [profile]);
    await db.query('SELECT 1 FROM wallets WHERE profile_id=$1 FOR UPDATE', [profile]);
  }

  async function walletOperation(profile, operation) {
    return transaction(pool, async db => {
      await lockWallet(db, profile);
      return operation(db);
    });
  }

  function route(method, url, access, params, body, handler) {
    app.route({
      method, url, handler, ...(access && { onRequest: access }),
      schema: {
        ...(params && { params: object(params) }),
        ...(body && { body }),
      },
    });
  }

  const game = { game: slug };
  const item = { item: slug };
  const score = { score: scoreId };
  const games = 'slug,title,description,category,url,published,created_at';
  const rules = 'slug,game_slug,credits,enabled,daily_limit';
  route('GET', '/health', null, null, null, async () => {
    await pool.query('SELECT 1 FROM shop_items LIMIT 1');
    return { status: 'ok' };
  });
  route('GET', '/api/categories', null, null, null,
    () => rows(pool, 'SELECT slug,name FROM categories ORDER BY name,slug'));
  route('GET', '/api/games', null, null, null,
    () => rows(pool, `SELECT ${games} FROM games WHERE published ORDER BY title,slug`));
  route('GET', '/api/games/:game', null, game, null, async req => {
    const result = await one(pool, `SELECT ${games} FROM games WHERE slug=$1 AND published`, [req.params.game]);
    return result ?? fail(404, 'game_not_found');
  });
  route('GET', '/api/games/:game/scores', null, game, null, async req => {
    await activeGame(pool, req.params.game);
    return rows(pool, `SELECT best.display_name, best.score::text AS score, best.created_at
      FROM (
        SELECT DISTINCT ON (l.profile_id) p.display_name,l.score,l.created_at,l.id
        FROM leaderboards l JOIN profiles p ON p.id=l.profile_id
        WHERE l.game_slug=$1 AND l.verified
        ORDER BY l.profile_id,l.score DESC,l.id
      ) best ORDER BY best.score DESC,best.id LIMIT 50`, [req.params.game]);
  });

  route('GET', '/api/me', authenticate, null, null, req =>
    one(pool, `SELECT p.id,p.display_name,p.avatar,p.pilot_skin,p.portal_theme,p.chess_skin,p.created_at,
      EXISTS(SELECT 1 FROM shop_purchases WHERE profile_id=p.id AND item_slug='adfree-display') AS ad_free,
      CASE WHEN a.profile_id IS NULL THEN 'player' ELSE 'admin' END AS role
      FROM profiles p LEFT JOIN admin_users a ON a.profile_id=p.id WHERE p.id=$1`, [req.profile]));
  route('PATCH', '/api/me', authenticate, null, object({ displayName: text(80) }), req =>
    one(pool, 'UPDATE profiles SET display_name=$2 WHERE id=$1 RETURNING id,display_name',
      [req.profile, req.body.displayName.trim()]));

  route('GET', '/api/me/favorites', authenticate, null, null, req =>
    rows(pool, `SELECT g.slug,g.title,g.category,g.url FROM favorites f JOIN games g
      ON g.slug=f.game_slug WHERE f.profile_id=$1 AND g.published ORDER BY g.slug`, [req.profile]));
  route('PUT', '/api/me/favorites/:game', authenticate, game, null, async req => {
    await activeGame(pool, req.params.game);
    await pool.query('INSERT INTO favorites(profile_id,game_slug) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.profile, req.params.game]);
    return { favorite: true };
  });
  route('DELETE', '/api/me/favorites/:game', authenticate, game, null, async (req, reply) => {
    await pool.query('DELETE FROM favorites WHERE profile_id=$1 AND game_slug=$2', [req.profile, req.params.game]);
    return reply.code(204).send();
  });

  route('GET', '/api/me/progress/:game', authenticate, game, null, async req => {
    const progress = await one(pool, `SELECT state,version,updated_at FROM game_progress
      WHERE profile_id=$1 AND game_slug=$2`, [req.profile, req.params.game]);
    return progress ?? fail(404, 'progress_not_found');
  });
  route('PUT', '/api/me/progress/:game', authenticate, game,
    object({ state: { type: 'object', additionalProperties: true }, version: integer(0, 2147483646) }),
    async req => {
      await activeGame(pool, req.params.game);
      const params = [req.profile, req.params.game, req.body.state];
      const progress = req.body.version === 0
        ? await one(pool, `INSERT INTO game_progress(profile_id,game_slug,state) VALUES ($1,$2,$3)
          ON CONFLICT DO NOTHING RETURNING state,version,updated_at`, params)
        : await one(pool, `UPDATE game_progress SET state=$3,version=version+1,updated_at=now()
          WHERE profile_id=$1 AND game_slug=$2 AND version=$4 RETURNING state,version,updated_at`,
          [...params, req.body.version]);
      return progress ?? fail(409, 'progress_version_conflict');
    });

  route('POST', '/api/games/:game/scores', authenticate, game,
    object({ score: integer(0, Number.MAX_SAFE_INTEGER), bestOnly: boolean }, ['score']), async (req, reply) => {
      const submitted = await transaction(pool,async db=>{
        await db.query('SELECT 1 FROM profiles WHERE id=$1 FOR UPDATE',[req.profile]);
        await activeGame(db,req.params.game);
        if(req.body.bestOnly){
          const prior=await one(db,`SELECT id::text,score::text,verified,created_at FROM leaderboards
            WHERE profile_id=$1 AND game_slug=$2 AND score >= $3 ORDER BY score DESC,id LIMIT 1`,
            [req.profile,req.params.game,req.body.score]);
          if(prior)return prior;
        }
        const recent = await one(db,`SELECT count(*)::int AS count FROM leaderboards
          WHERE profile_id=$1 AND created_at>=now()-interval '1 minute'`,[req.profile]);
        if(recent.count>=8){reply.header('retry-after','60');fail(429,'score_limit');}
        return one(db,`INSERT INTO leaderboards(game_slug,profile_id,score)
          VALUES ($1,$2,$3) RETURNING id::text,score::text,verified,created_at`,
          [req.params.game,req.profile,req.body.score]);
      });
      return reply.code(201).send(submitted);
    });
  route('GET', '/api/me/scores', authenticate, null, null, req =>
    rows(pool, req.query.view === 'recent-games' ? `SELECT id::text,game_slug,score::text,verified,created_at FROM (
      SELECT DISTINCT ON (game_slug) id,game_slug,score,verified,created_at FROM leaderboards
      WHERE profile_id=$1 AND created_at BETWEEN now()-interval '72 hours' AND now()
      ORDER BY game_slug,created_at DESC,id DESC
    ) AS recent ORDER BY created_at DESC,id DESC` : `SELECT id::text,game_slug,score::text,verified,created_at FROM leaderboards
      WHERE profile_id=$1 ORDER BY id DESC LIMIT 100`, [req.profile]));

  route('GET', '/api/me/wallet', authenticate, null, null, async req => {
    const wallet = await one(pool, 'SELECT balance::text FROM wallets WHERE profile_id=$1', [req.profile]);
    return wallet ?? { balance: '0' };
  });
  route('GET', '/api/me/wallet/transactions', authenticate, null, null, req =>
    rows(pool, `SELECT id,amount::text,reason,created_at FROM wallet_transactions
      WHERE profile_id=$1 ORDER BY created_at DESC,id DESC LIMIT 100`, [req.profile]));
  async function adsAreActive(db){
    if(!adsensePublisher && !adsterra)return false;
    const slot=await one(db,`SELECT provider,external_id FROM ad_placements WHERE slug='home-feed' AND enabled`);
    return Boolean(slot && (slot.provider==='adsterra'?adsterra:adsensePublisher) && validDisplayPlacement('home-feed',slot.provider,slot.external_id));
  }
  route('GET', '/api/shop', null, null, null, async () => {
    const [items,adsActive]=await Promise.all([
      rows(pool,'SELECT slug,title,price,kind,description FROM shop_items WHERE published ORDER BY slug'),
      adsAreActive(pool),
    ]);
    return items.map(item=>({...item,available:item.slug!=='adfree-display'||adsActive}));
  });
  route('GET', '/api/me/purchases', authenticate, null, null, req =>
    rows(pool, 'SELECT item_slug,transaction_id FROM shop_purchases WHERE profile_id=$1 ORDER BY item_slug', [req.profile]));
  route('POST', '/api/shop/:item/purchase', authenticate, item, null, req =>
    walletOperation(req.profile, async db => {
      const args = [req.profile, req.params.item];
      const existing = await one(db, 'SELECT transaction_id FROM shop_purchases WHERE profile_id=$1 AND item_slug=$2', args);
      if (existing) return existing;
      const product = await one(db, 'SELECT price FROM shop_items WHERE slug=$1 AND published FOR SHARE', [req.params.item]);
      if (!product) fail(404, 'item_not_found');
      if(req.params.item==='adfree-display'&&!await adsAreActive(db))fail(409,'ads_pass_unavailable');
      const entry = await moveCredits(db, req.profile, -product.price, 'shop:' + req.params.item);
      return one(db, `INSERT INTO shop_purchases(profile_id,item_slug,transaction_id)
        VALUES ($1,$2,$3) RETURNING transaction_id`, [...args, entry.id]);
    }));

  route('GET', '/api/rewards', null, null, null, () =>
    rows(pool, `SELECT ${rules} FROM reward_rules WHERE enabled AND source='verified_score' ORDER BY slug`));
  route('POST', '/api/rewards/:rule/claim', authenticate, { rule: slug }, object({ scoreId }), req =>
    walletOperation(req.profile, async db => {
      const args = [req.profile, req.params.rule, req.body.scoreId];
      const existing = await one(db, `SELECT transaction_id FROM score_reward_claims
        WHERE profile_id=$1 AND rule_slug=$2 AND score_id=$3`, args);
      if (existing) return existing;
      const rule = await one(db, `SELECT r.credits,r.daily_limit FROM reward_rules r
        JOIN leaderboards l ON (r.game_slug IS NULL OR l.game_slug=r.game_slug)
        JOIN games g ON g.slug=l.game_slug AND g.published
        WHERE l.profile_id=$1 AND r.slug=$2 AND l.id=$3 AND l.verified
          AND r.enabled AND r.source='verified_score' FOR SHARE OF r,l,g`, args);
      if (!rule) fail(404, 'reward_not_eligible');
      const { day, count } = await one(db, `SELECT (now() AT TIME ZONE 'UTC')::date::text AS day,
        count(*)::integer AS count FROM score_reward_claims WHERE profile_id=$1 AND rule_slug=$2
        AND claimed_day=(now() AT TIME ZONE 'UTC')::date`, args.slice(0, 2));
      if (count >= rule.daily_limit) fail(409, 'daily_reward_limit');
      const entry = await moveCredits(db, req.profile, rule.credits, 'reward:' + req.params.rule);
      return one(db, `INSERT INTO score_reward_claims(profile_id,rule_slug,score_id,claimed_day,transaction_id)
        VALUES ($1,$2,$3,$4,$5) RETURNING transaction_id`, [...args, day, entry.id]);
    }));

  function audited(method, url, params, body, action, handler) {
    route(method,url,admin,params,body,req=>transaction(pool,async db=>{
      const result=await handler(req,db);
      await db.query('INSERT INTO admin_audit(actor,action,target) VALUES($1,$2,$3)',
        [req.profile,action,String(Object.values(req.params)[0])]);
      return result;
    }));
  }
  const tvFields = 'slug,title,platform,video_id,published,featured,position,created_at,updated_at';
  route('GET', '/api/tv/videos', null, null, null, () =>
    rows(pool, 'SELECT '+tvFields+' FROM nexotv_videos WHERE published ORDER BY featured DESC,position,created_at DESC LIMIT 200'));
  route('GET', '/api/admin/tv/videos', admin, null, null, () =>
    rows(pool, 'SELECT '+tvFields+' FROM nexotv_videos ORDER BY featured DESC,position,created_at DESC LIMIT 500'));
  audited('PUT', '/api/admin/tv/videos/:slug', {slug}, object({
    title:text(150),platform:{type:'string',enum:['youtube','tiktok']},
    video_id:text(25),published:boolean,featured:boolean,position:integer(0,1000000)
  }), 'tv.video.upsert', async (req,db)=>{
    const b=req.body;
    if (!(b.platform==='youtube'?/^[A-Za-z0-9_-]{11}$/:/^[0-9]{10,25}$/).test(b.video_id)) fail(400,'invalid_video_id');
    return one(db, 'INSERT INTO nexotv_videos(slug,title,platform,video_id,published,featured,position) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(slug) DO UPDATE SET title=EXCLUDED.title,platform=EXCLUDED.platform,video_id=EXCLUDED.video_id,published=EXCLUDED.published,featured=EXCLUDED.featured,position=EXCLUDED.position,updated_at=now() RETURNING '+tvFields,[req.params.slug,b.title.trim(),b.platform,b.video_id,b.published,b.featured,b.position]);
  });
  route('GET', '/api/admin/games', admin, null, null,
    () => rows(pool, `SELECT ${games} FROM games ORDER BY slug`));
  audited('PUT', '/api/admin/games/:game', game, object({
    title: text(120), description: text(4000), category: slug, published: boolean,
    url: { type: 'string', pattern: '^/juegos/[a-z0-9-]+/$', maxLength: 100 },
  }), 'game.update', (req,db) => {
    const { title, description, category, url, published } = req.body;
    return one(db, `INSERT INTO games(slug,title,description,category,url,published)
      VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(slug) DO UPDATE SET title=EXCLUDED.title,
      description=EXCLUDED.description,category=EXCLUDED.category,url=EXCLUDED.url,
      published=EXCLUDED.published RETURNING ${games}`,
    [req.params.game, title, description, category, url, published]);
  });
  route('GET', '/api/admin/scores/pending', admin, null, null, () =>
    rows(pool, `SELECT id::text,game_slug,profile_id,score::text,created_at FROM leaderboards
      WHERE NOT verified ORDER BY id DESC LIMIT 100`));
  route('GET','/api/daily/missions',null,null,null,()=>dailyBoard(pool));
  route('GET','/api/me/daily/missions',authenticate,null,null,req=>dailyBoard(pool,req.profile));
  audited('PUT','/api/admin/scores/:score',score,object({verified:boolean}),'score.moderate',async(req,db)=>{
    const scoreOwner = await one(db,'SELECT profile_id FROM leaderboards WHERE id=$1',[req.params.score]);
    if(!scoreOwner)return fail(404,'score_not_found');
    if(req.body.verified && scoreOwner.profile_id)await lockWallet(db,scoreOwner.profile_id);
    const entry = await one(db, `UPDATE leaderboards SET verified=$2 WHERE id=$1
      RETURNING id::text,verified,profile_id,game_slug,score,
        (created_at AT TIME ZONE 'UTC')::date::text AS day`, [req.params.score, req.body.verified]);
    if(!entry)return fail(404,'score_not_found');
    if(entry.verified && entry.profile_id)await awardDailyScore(db,entry,moveCredits);
    return {id:entry.id,verified:entry.verified};
  });
  route('GET','/api/admin/shop',admin,null,null,()=>rows(pool,'SELECT slug,title,price,published,kind,description FROM shop_items ORDER BY slug'));
  audited('PUT', '/api/admin/shop/:item', item,
    object({ title: text(120), price: integer(1, 1000000), published: boolean }), 'shop.update', (req,db) =>
      one(db, `INSERT INTO shop_items(slug,title,price,published) VALUES ($1,$2,$3,$4)
        ON CONFLICT(slug) DO UPDATE SET title=EXCLUDED.title,price=EXCLUDED.price,published=EXCLUDED.published
        RETURNING slug,title,price,published`,
      [req.params.item, req.body.title, req.body.price, req.body.published]));
  route('GET','/api/admin/rewards',admin,null,null,()=>rows(pool,`SELECT ${rules} FROM reward_rules WHERE source='verified_score' ORDER BY slug`));
  audited('PUT', '/api/admin/rewards/:rule', { rule: slug }, object({
    game: { anyOf: [slug, { type: 'null' }] }, credits: integer(1, 10000),
    dailyLimit: integer(1, 20), enabled: boolean,
  }), 'reward.update', async (req,db) => {
    const { game: gameSlug, credits, dailyLimit, enabled } = req.body;
    const rule = await one(db, `INSERT INTO reward_rules(slug,game_slug,credits,daily_limit,enabled,source)
      VALUES ($1,$2,$3,$4,$5,'verified_score') ON CONFLICT(slug) DO UPDATE SET
      game_slug=EXCLUDED.game_slug,credits=EXCLUDED.credits,daily_limit=EXCLUDED.daily_limit,enabled=EXCLUDED.enabled
      WHERE reward_rules.source='verified_score' RETURNING ${rules}`,
    [req.params.rule, gameSlug, credits, dailyLimit, enabled]);
    return rule ?? fail(409, 'reserved_reward_rule');
  });
  installRoblox({pool,route,admin,object,slug,boolean,fail});
  installChessRooms({pool,route,authenticate,object,fail});
  installAdsterraReports({route,admin,token:adsterraApiKey,fetcher:adsterraReportFetch});
  installShrinkMe({pool,route,admin,slug,object,text,boolean,fail,token:shrinkMeToken,fetcher:shrinkMeFetch});
  installExperience({pool,route,authenticate,admin,walletOperation,moveCredits,activeGame,fail,
    slug,object,text,boolean,adsensePublisher,adsterra});
  return app;
}

