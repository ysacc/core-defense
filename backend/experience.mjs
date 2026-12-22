import { pilotSkins } from '../pilot.mjs';
import { avatarNames } from '../avatars.mjs';
import playgamaCatalog from './playgama-catalog.json' with {type:'json'};
import { partnerProviders } from '../partner-providers.mjs';
import { one, rows, transaction } from './db.mjs';
import { dailyQuestions } from '../desafio/questions.mjs';
import {installMonetization,validDisplayPlacement} from './monetization.mjs';

export function installExperience({ pool, route, authenticate, admin, walletOperation, moveCredits,
  activeGame, fail, slug, object, text, boolean, adsensePublisher, adsterra }) {
  const avatarChoice = {enum:Object.keys(avatarNames)};
  const uuid = { type: 'string', pattern: '^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$' };
  const id = { type: 'string', pattern: '^[1-9][0-9]{0,18}$' };
  const https = { type: 'string', minLength: 9, maxLength: 300 };
  function safeUrl(raw) {
    try {
      const url = new URL(raw);
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
    } catch {}
    return fail(400, 'invalid_https_url');
  }

  route('POST','/api/games/:game/sessions',authenticate,{game:slug},object({id:uuid}),req =>
    transaction(pool, async db => {
      await db.query('SELECT 1 FROM profiles WHERE id=$1 FOR UPDATE',[req.profile]);
      const existing = await one(db,'SELECT id,game_slug,started_at,ended_at FROM game_sessions WHERE profile_id=$1 AND id=$2',
        [req.profile,req.body.id]);
      if (existing) {
        if (existing.game_slug !== req.params.game) fail(409, 'session_game_conflict');
        return existing;
      }
      await activeGame(db,req.params.game);
      const recent = await one(db,`SELECT count(*)::int AS count FROM game_sessions
        WHERE profile_id=$1 AND started_at >= now()-interval '1 minute'`,[req.profile]);
      if (recent.count >= 12) fail(429,'session_limit');
      const gameSession = await one(db,`INSERT INTO game_sessions(id,game_slug,profile_id)
        VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,game_slug,started_at,ended_at`,
        [req.body.id,req.params.game,req.profile]);
      return gameSession ?? fail(409,'session_conflict');
    }));
  route('PUT','/api/me/sessions/:id',authenticate,{id:uuid},null, async req => {
    const session = await one(pool,`UPDATE game_sessions SET ended_at=coalesce(ended_at,now())
      WHERE id=$1 AND profile_id=$2 RETURNING id,game_slug,started_at,ended_at`,[req.params.id,req.profile]);
    return session ?? fail(404,'session_not_found');
  });
  route('GET','/api/me/sessions',authenticate,null,null,req => rows(pool,`
    ${req.query.view === 'recent-games' ? `SELECT * FROM (
      SELECT DISTINCT ON (game_slug) id,game_slug,started_at,ended_at FROM game_sessions
      WHERE profile_id=$1 AND started_at BETWEEN now()-interval '72 hours' AND now()
      ORDER BY game_slug,started_at DESC,id
    ) AS recent ORDER BY started_at DESC,id` : `SELECT id,game_slug,started_at,ended_at FROM game_sessions WHERE profile_id=$1
    ORDER BY started_at DESC,id LIMIT 50`}`,[req.profile]));
  route('GET','/api/activity/popular',null,null,null,() => rows(pool,`
    SELECT s.game_slug,count(*)::int AS plays FROM game_sessions s JOIN games g ON g.slug=s.game_slug
    WHERE g.published AND s.ended_at-s.started_at BETWEEN interval '10 seconds' AND interval '4 hours'
      AND s.started_at >= now()-interval '30 days'
    GROUP BY s.game_slug ORDER BY plays DESC,s.game_slug LIMIT 50`));
  route('GET','/api/me/activity',authenticate,null,null,req => one(pool,`
    WITH totals AS (
      SELECT count(*)::int AS plays,count(DISTINCT game_slug)::int AS games,
        count(*) FILTER (WHERE ended_at-started_at BETWEEN interval '10 seconds' AND interval '4 hours')::int AS finished
      FROM game_sessions WHERE profile_id=$1
    )
    SELECT *,finished*10 AS xp,1+finished/10 AS level,
      array_remove(ARRAY[CASE WHEN finished>=1 THEN 'Primera sesión' END,
        CASE WHEN games>=5 THEN 'Exploración' END,CASE WHEN finished>=10 THEN 'Diez sesiones' END],NULL) AS achievements
    FROM totals`,[req.profile]));
  route('GET','/api/me/daily',authenticate,null,null,req => one(pool,`
    SELECT (now() AT TIME ZONE 'UTC')::date::text AS day,
      EXISTS(SELECT 1 FROM daily_credit_claims WHERE profile_id=$1 AND day=(now() AT TIME ZONE 'UTC')::date) AS claimed,
      EXISTS(SELECT 1 FROM game_sessions WHERE profile_id=$1
        AND ended_at >= date_trunc('day',now(),'UTC')
        AND ended_at-started_at BETWEEN interval '10 seconds' AND interval '4 hours') AS eligible,
      10 AS credits`,[req.profile]));
  const daySql = "(now() AT TIME ZONE 'UTC')::date";
  const priorDaily = (db,profile) => one(db,`SELECT transaction_id FROM daily_credit_claims
    WHERE profile_id=$1 AND day=${daySql}`,[profile]);
  async function awardDaily(db,profile,reason){
    const entry = await moveCredits(db,profile,10,reason);
    return one(db,`INSERT INTO daily_credit_claims(profile_id,day,transaction_id)
      VALUES($1,${daySql},$2) RETURNING transaction_id`,[profile,entry.id]);
  }
  route('POST','/api/me/daily/claim',authenticate,null,null,req =>
    walletOperation(req.profile, async db => {
      const prior = await priorDaily(db,req.profile);
      if (prior) return prior;
      const eligible = await one(db,`SELECT 1 FROM game_sessions WHERE profile_id=$1
        AND ended_at >= date_trunc('day',now(),'UTC')
        AND ended_at-started_at BETWEEN interval '10 seconds' AND interval '4 hours' LIMIT 1`,[req.profile]);
      if (!eligible) fail(409,'daily_not_eligible');
      return awardDaily(db,req.profile,'mission:daily-session');
    }));
  route('POST','/api/me/daily/challenge',authenticate,null,object({
    day:{type:'string',pattern:'^[0-9]{4}-[0-9]{2}-[0-9]{2}$'},
    answers:{type:'array',minItems:10,maxItems:10,items:{type:'integer',minimum:-1000,maximum:1000}},
  }),req=>walletOperation(req.profile,async db=>{
    const {day}=await one(db,`SELECT ${daySql}::text AS day`);
    if(req.body.day!==day)fail(409,'daily_challenge_expired');
    if(!dailyQuestions(day).every(({answer},index)=>answer===req.body.answers[index]))
      fail(400,'daily_challenge_incorrect');
    const prior=await priorDaily(db,req.profile);
    const transaction=prior??await awardDaily(db,req.profile,'mission:daily-challenge');
    const {balance}=await one(db,'SELECT balance::text AS balance FROM wallets WHERE profile_id=$1',[req.profile]);
    return {...transaction,credited:prior?0:10,balance};
  }));
  route('GET','/api/me/wallet/totals',authenticate,null,null,req => one(pool,`
    SELECT coalesce(sum(amount) FILTER (WHERE amount>0),0)::text AS earned,
      coalesce(-sum(amount) FILTER (WHERE amount<0),0)::text AS spent
    FROM wallet_transactions WHERE profile_id=$1`,[req.profile]));
  async function requireItem(profile,item){
    if(!await one(pool,'SELECT 1 FROM shop_purchases WHERE profile_id=$1 AND item_slug=$2',[profile,item]))
      fail(403,'item_required');
  }
  route('PUT','/api/me/pilot',authenticate,null,object({skin:{enum:Object.keys(pilotSkins)}}),async req=>{
    const {skin}=req.body;
    if(skin!=='cadete')await requireItem(req.profile,'pilot-'+skin);
    return one(pool,'UPDATE profiles SET pilot_skin=$2 WHERE id=$1 RETURNING pilot_skin',[req.profile,skin]);
  });
  route('PUT','/api/me/avatar',authenticate,null,object({avatar:avatarChoice}),async req=>{
    const {avatar}=req.body;
    if(avatar!=='nova')await requireItem(req.profile,'avatar-'+avatar);
    return one(pool,'UPDATE profiles SET avatar=$2 WHERE id=$1 RETURNING avatar',[req.profile,avatar]);
  });
  route('PUT','/api/me/appearance',authenticate,null,object({
    theme:{enum:['dark','light','violet','aurora']},chessSkin:{enum:['classic','ember']},avatar:avatarChoice,
  },[]),async req=>{
    const {theme,chessSkin,avatar}=req.body;
    if(!theme&&!chessSkin&&!avatar)fail(400,'invalid_input');
    if(['violet','aurora'].includes(theme))await requireItem(req.profile,'theme-'+theme);
    if(chessSkin==='ember')await requireItem(req.profile,'skin-chess-ember');
    if(avatar&&avatar!=='nova')await requireItem(req.profile,'avatar-'+avatar);
    return one(pool,`UPDATE profiles SET portal_theme=coalesce($2,portal_theme),chess_skin=coalesce($3,chess_skin),avatar=coalesce($4,avatar)
      WHERE id=$1 RETURNING portal_theme,chess_skin,avatar`,[req.profile,theme??null,chessSkin??null,avatar??null]);
  });
  route('POST','/api/activity/visit',null,null,object({id:uuid,catalogViewId:uuid},['id']),async req=>{
    const {id,catalogViewId}=req.body;
    if(catalogViewId){
      await pool.query(`WITH visit AS (INSERT INTO consented_visits(id) VALUES($1) ON CONFLICT DO NOTHING)
        INSERT INTO catalog_view_events(id) VALUES($2) ON CONFLICT DO NOTHING`,[id,catalogViewId]);
    }else{
      await pool.query('INSERT INTO consented_visits(id) VALUES($1) ON CONFLICT DO NOTHING',[id]);
    }
    return {recorded:true};
  });
  route('POST','/api/activity/partner-game',authenticate,null,object({
    id:uuid,provider:{enum:Object.keys(partnerProviders)},game:{type:'string',pattern:'^[a-z0-9-]{1,45}$'},
    stage:{enum:['request','frame-load','early-exit']},
  }),async req=>{
    const {id,provider,game,stage}=req.body;
    if(stage==='request') {
      return transaction(pool,async db=>{
        await db.query('SELECT id FROM profiles WHERE id=$1 FOR UPDATE',[req.profile]);
        const previous=await one(db,'SELECT profile_id,provider,game_slug FROM partner_game_attempts WHERE id=$1',[id]);
        if(previous) {
          if(previous.profile_id!==req.profile||previous.provider!==provider||previous.game_slug!==game)fail(404,'attempt_not_found');
          return {recorded:true};
        }
        const rate=await one(db,`SELECT count(*)::int AS total FROM partner_game_attempts
          WHERE profile_id=$1 AND requested_at>now()-interval '1 hour'`,[req.profile]);
        if(rate.total>=40)fail(429,'attempt_limit_reached');
        await db.query(`INSERT INTO partner_game_attempts(id,profile_id,provider,game_slug)
          VALUES($1,$2,$3,$4)`,[id,req.profile,provider,game]);
        return {recorded:true};
      });
    }
    const updated=await one(pool,`UPDATE partner_game_attempts
      SET loaded_at=CASE WHEN $5='frame-load' AND early_exit_at IS NULL THEN coalesce(loaded_at,now()) ELSE loaded_at END,
          early_exit_at=CASE WHEN $5='early-exit' AND loaded_at IS NULL THEN coalesce(early_exit_at,now()) ELSE early_exit_at END
      WHERE id=$1 AND profile_id=$2 AND provider=$3 AND game_slug=$4
        AND requested_at>=now()-interval '1 hour' RETURNING id`,[id,req.profile,provider,game,stage]);
    if(!updated)fail(404,'attempt_not_found');
    return {recorded:true};
  });
  // Anonymous first-party measurements, separate from account-linked gameplay.
  const trafficTitles = new Map(playgamaCatalog.map(game=>[game.provider+':'+game.slug,game.title]));
  route('POST','/api/activity/game-traffic',null,null,object({
    id:uuid,provider:{enum:['nexo',...Object.keys(partnerProviders)]},game:{type:'string',pattern:'^[a-z0-9-]{1,80}$'},
    stage:{enum:['view','frame-request','frame-load','load-click']},
  }),async(req,reply)=>{
    if(req.headers.origin!=='https://games.nexodistrito.lat' || req.headers['sec-fetch-site']!=='same-origin' || req.headers['sec-gpc']==='1')fail(403,'traffic_origin_denied');
    const {id,provider,game,stage}=req.body;
    if(provider==='nexo'){
      if(stage!=='view')fail(400,'invalid_traffic_stage');
      await activeGame(pool,game);
    }else if(game.length>45)fail(400,'invalid_traffic_game');
    if(stage==='view'){
      await pool.query(`INSERT INTO game_traffic_events(id,provider,game_slug) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,[id,provider,game]);
    }else{
      const row=await one(pool,`UPDATE game_traffic_events SET
        frame_requested_at=CASE WHEN $4='frame-request' THEN coalesce(frame_requested_at,now()) ELSE frame_requested_at END,
        frame_loaded_at=CASE WHEN $4='frame-load' AND frame_requested_at IS NOT NULL THEN coalesce(frame_loaded_at,now()) ELSE frame_loaded_at END,
        load_clicked_at=CASE WHEN $4='load-click' THEN coalesce(load_clicked_at,now()) ELSE load_clicked_at END
        WHERE id=$1 AND provider=$2 AND game_slug=$3 AND viewed_at>=now()-interval '4 hours' RETURNING id`,[id,provider,game,stage]);
      if(!row)fail(404,'traffic_view_not_found');
    }
    return reply.code(204).send();
  });
  route('GET','/api/admin/game-traffic',admin,null,null,async()=>{
    const [observed,own,legacy,first]=await Promise.all([
      rows(pool,`SELECT provider,game_slug,count(*)::int AS page_views,count(frame_requested_at)::int AS frame_requests,
        count(frame_loaded_at)::int AS frames_loaded,count(load_clicked_at)::int AS load_clicks
        FROM game_traffic_events WHERE viewed_at>=now()-interval '30 days' GROUP BY provider,game_slug`),
      rows(pool,`SELECT g.slug AS game_slug,g.title,count(s.id)::int AS starts,count(s.ended_at)::int AS closes
        FROM games g LEFT JOIN game_sessions s ON s.game_slug=g.slug AND s.started_at>=now()-interval '30 days'
        WHERE g.published OR s.id IS NOT NULL GROUP BY g.slug,g.title`),
      rows(pool,`SELECT provider,game_slug,count(*)::int AS legacy_requests,count(loaded_at)::int AS legacy_frames
        FROM partner_game_attempts WHERE requested_at>=now()-interval '30 days' GROUP BY provider,game_slug`),
      one(pool,`SELECT min(viewed_at)::text AS first_observed_at FROM game_traffic_events`),
    ]);
    const list=new Map();
    function get(provider,game,title){
      const key=provider+':'+game;
      if(!list.has(key))list.set(key,{provider,game_slug:game,title:title??trafficTitles.get(key)??game,page_views:0,frame_requests:provider==='nexo'?null:0,
        frames_loaded:provider==='nexo'?null:0,load_clicks:provider==='nexo'?null:0,starts:provider==='nexo'?0:null,closes:provider==='nexo'?0:null,
        legacy_requests:provider==='nexo'?null:0,legacy_frames:provider==='nexo'?null:0});
      return list.get(key);
    }
    for(const row of own)Object.assign(get('nexo',row.game_slug,row.title),row,{provider:'nexo'});
    for(const row of observed)Object.assign(get(row.provider,row.game_slug),row);
    for(const row of legacy)Object.assign(get(row.provider,row.game_slug),row);
    return {first_observed_at:first.first_observed_at,games:[...list.values()].sort((a,b)=>b.page_views-a.page_views || b.frame_requests-a.frame_requests || b.starts-a.starts || a.title.localeCompare(b.title,'es'))};
  });
  route('GET','/api/admin/partner-traffic',admin,null,null,()=>rows(pool,`
    SELECT provider,game_slug,count(*)::int AS launch_requests,count(loaded_at)::int AS frames_loaded,
           count(early_exit_at)::int AS exits_before_load
    FROM partner_game_attempts WHERE requested_at>=now()-interval '30 days'
    GROUP BY provider,game_slug ORDER BY launch_requests DESC LIMIT 100`));
  route('POST','/api/me/activity/conversion',authenticate,null,object({id:uuid}),async req=>{
    await pool.query(`UPDATE consented_visits v SET converted_profile=p.id,converted_at=now()
      FROM profiles p WHERE p.id=$1 AND v.id=$2 AND v.converted_at IS NULL AND p.created_at>=v.first_seen
        AND NOT EXISTS(SELECT 1 FROM consented_visits WHERE converted_profile=p.id)`,[req.profile,req.body.id]);
    return {recorded:true};
  });
  route('GET','/api/partners',null,null,null,() =>
    rows(pool,'SELECT id::text,title,url FROM affiliate_links WHERE published ORDER BY id DESC LIMIT 30'));

  function audited(method,path,params,body,action,target,handler) {
    route(method,path,admin,params,body,req => transaction(pool,async db => {
      const result = await handler(db,req);
      await db.query('INSERT INTO admin_audit(actor,action,target) VALUES($1,$2,$3)',
        [req.profile,action,String(target(req,result))]);
      return result;
    }));
  }
  audited('PUT','/api/admin/categories/:category',{category:slug},object({name:text(100)}),
    'category.update',req=>req.params.category,(db,req)=>one(db,`
      INSERT INTO categories(slug,name) VALUES($1,$2) ON CONFLICT(slug)
      DO UPDATE SET name=excluded.name RETURNING slug,name`,[req.params.category,req.body.name]));
  route('GET','/api/admin/providers',admin,null,null,()=>rows(pool,
    'SELECT id::text,name,website,approved FROM providers ORDER BY name LIMIT 200'));
  const provider = object({name:text(120),website:https,approved:boolean});
  audited('POST','/api/admin/providers',null,provider,'provider.create',(_,res)=>res.id,(db,req)=>one(db,`
    INSERT INTO providers(name,website,approved) VALUES($1,$2,$3) RETURNING id::text,name,website,approved`,
    [req.body.name,safeUrl(req.body.website),req.body.approved]));
  audited('PUT','/api/admin/providers/:id',{id},provider,'provider.update',req=>req.params.id,async(db,req)=>{
    const result = await one(db,`UPDATE providers SET name=$2,website=$3,approved=$4 WHERE id=$1
      RETURNING id::text,name,website,approved`,[req.params.id,req.body.name,safeUrl(req.body.website),req.body.approved]);
    return result ?? fail(404,'provider_not_found');
  });
  route('GET','/api/admin/players',admin,null,null,()=>rows(pool,`
    SELECT p.id,p.display_name,p.created_at,EXISTS(SELECT 1 FROM admin_users a WHERE a.profile_id=p.id) AS admin
    FROM profiles p ORDER BY p.created_at DESC LIMIT 100`));
  audited('PUT','/api/admin/players/:id/role',{id:uuid},object({admin:boolean}),
    'role.update',req=>req.params.id,async(db,req)=>{
      if (req.params.id===req.profile) fail(409,'cannot_change_own_role');
      await db.query("SELECT pg_advisory_xact_lock(hashtext('arcade-nexus:role-change'))");
      if (!await one(db,'SELECT 1 FROM admin_users WHERE profile_id=$1',[req.profile])) fail(403,'admin_required');
      if (!await one(db,'SELECT 1 FROM profiles WHERE id=$1',[req.params.id])) fail(404,'player_not_found');
      if (req.body.admin) await db.query('INSERT INTO admin_users(profile_id) VALUES($1) ON CONFLICT DO NOTHING',[req.params.id]);
      else await db.query('DELETE FROM admin_users WHERE profile_id=$1',[req.params.id]);
      return {admin:req.body.admin};
    });
  route('GET','/api/admin/wallet/transactions',admin,null,null,()=>rows(pool,`
    SELECT id,profile_id,amount::text,reason,created_at FROM wallet_transactions ORDER BY created_at DESC LIMIT 100`));
  route('GET','/api/admin/audit',admin,null,null,()=>rows(pool,`
    SELECT id::text,actor,action,target,created_at FROM admin_audit ORDER BY id DESC LIMIT 100`));
  route('GET','/api/admin/errors',admin,null,null,()=>rows(pool,`
    SELECT id::text,route,code,created_at FROM application_errors ORDER BY id DESC LIMIT 100`));
  route('GET','/api/admin/statistics',admin,null,null,()=>one(pool,`
    SELECT
      (SELECT count(DISTINCT profile_id)::int FROM game_sessions WHERE started_at>=now()-interval '7 days') AS active_7d,
      (SELECT count(*)::int FROM profiles WHERE created_at>=now()-interval '30 days') AS new_profiles_30d,
      (SELECT count(*)::int FROM game_sessions WHERE started_at>=now()-interval '30 days') AS starts_30d,
      (SELECT count(ended_at)::int FROM game_sessions WHERE started_at>=now()-interval '30 days') AS finishes_30d,
      (SELECT round(avg(extract(epoch FROM ended_at-started_at)))::int FROM game_sessions
        WHERE started_at>=now()-interval '30 days' AND ended_at-started_at<=interval '4 hours') AS average_seconds_30d,
      (SELECT count(*)::int FROM (SELECT profile_id FROM game_sessions
        WHERE profile_id IS NOT NULL AND started_at>=now()-interval '30 days'
        GROUP BY profile_id HAVING count(DISTINCT (started_at AT TIME ZONE 'UTC')::date)>1) returning_profiles) AS returning_30d,
      (SELECT count(*)::int FROM consented_visits WHERE first_seen>=now()-interval '30 days') AS visitors_30d,
      (SELECT count(converted_at)::int FROM consented_visits WHERE first_seen>=now()-interval '30 days') AS conversions_30d,
      (SELECT coalesce(sum(amount) FILTER (WHERE amount>0),0)::text FROM wallet_transactions) AS issued,
      (SELECT coalesce(-sum(amount) FILTER (WHERE amount<0),0)::text FROM wallet_transactions) AS spent`));
  route('POST','/api/activity/district-view',null,null,null,async(req,reply)=>{
    if(req.headers.origin!=='https://nexodistrito.lat' || req.headers['sec-fetch-site']!=='same-origin'){
      fail(403,'district_origin_denied');
    }
    await pool.query(`INSERT INTO district_page_views (day,views)
      VALUES ((now() AT TIME ZONE 'America/Lima')::date,1)
      ON CONFLICT (day) DO UPDATE SET views=district_page_views.views+1`);
    return reply.code(204).send();
  });
  route('GET','/api/admin/district-traffic',admin,null,null,()=>rows(pool,`
    SELECT day::text AS day,views::text AS district_views FROM district_page_views
    WHERE day >= (now() AT TIME ZONE 'America/Lima')::date - 29 ORDER BY day DESC`));
  route('GET','/api/admin/catalog-traffic',admin,null,null,()=>rows(pool,`
    WITH utc AS (SELECT (now() AT TIME ZONE 'UTC')::date AS today)
    SELECT day::text AS day,count(*)::int AS catalog_views
    FROM catalog_view_events,utc WHERE day>=today-29
    GROUP BY day ORDER BY day DESC`));
  route('GET','/api/admin/retention',admin,null,null,()=>rows(pool,`
    WITH bounds AS (SELECT (now() AT TIME ZONE 'UTC')::date AS today),
    first_play AS (
      SELECT profile_id,min((started_at AT TIME ZONE 'UTC')::date) AS first_day
      FROM game_sessions WHERE profile_id IS NOT NULL GROUP BY profile_id
    ), maturity(days) AS (VALUES (1),(7))
    SELECT f.first_day::text AS cohort,m.days,count(*)::int AS players,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM game_sessions g WHERE g.profile_id=f.profile_id
          AND g.started_at >= ((f.first_day+m.days)::timestamp AT TIME ZONE 'UTC')
          AND g.started_at < ((f.first_day+m.days+1)::timestamp AT TIME ZONE 'UTC')
      ))::int AS returned
    FROM first_play f CROSS JOIN maturity m CROSS JOIN bounds b
    WHERE f.first_day>=b.today-30 AND f.first_day+m.days<b.today
    GROUP BY f.first_day,m.days ORDER BY f.first_day DESC,m.days`));
  route('GET','/api/admin/ads',admin,null,null,()=>rows(pool,'SELECT slug,enabled,provider,external_id FROM ad_placements ORDER BY slug'));
  audited('PUT','/api/admin/ads/:slot',{slot:slug},object({provider:text(60),externalId:text(100),enabled:boolean},[]),
    'ad.configure',req=>req.params.slot,async(db,req)=>{
      const previous=await one(db,'SELECT enabled,provider,external_id FROM ad_placements WHERE slug=$1 FOR UPDATE',[req.params.slot]);
      if(!previous)fail(404,'placement_not_found');
      const enabled=req.body.enabled??previous.enabled;
      const provider=req.body.provider??previous.provider;
      const externalId=req.body.externalId??previous.external_id;
      if(enabled && !adsensePublisher && !adsterra)fail(409,'display_locked');
      if(enabled && !validDisplayPlacement(req.params.slot,provider,externalId))fail(400,'invalid_display_placement');
      if(enabled && !(provider==='adsterra'?adsterra:adsensePublisher))fail(409,'display_locked');
      const result = await one(db,`UPDATE ad_placements SET provider=$2,external_id=$3,enabled=$4
        WHERE slug=$1 RETURNING slug,enabled,provider,external_id`,[req.params.slot,provider,externalId,enabled]);
      return result ?? fail(404,'placement_not_found');
    });
  installMonetization({pool,route,admin,audited,object,fail,publisher:adsensePublisher,adsterra});
  route('GET','/api/admin/affiliates',admin,null,null,()=>rows(pool,
    'SELECT id::text,title,url,published FROM affiliate_links ORDER BY id DESC LIMIT 100'));
  const affiliate = object({title:text(120),url:https,published:boolean});
  audited('POST','/api/admin/affiliates',null,affiliate,'affiliate.create',(_,res)=>res.id,(db,req)=>one(db,`
    INSERT INTO affiliate_links(title,url,published) VALUES($1,$2,$3) RETURNING id::text,title,url,published`,
    [req.body.title,safeUrl(req.body.url),req.body.published]));
  audited('PUT','/api/admin/affiliates/:id',{id},affiliate,'affiliate.update',req=>req.params.id,async(db,req)=>{
    const result = await one(db,`UPDATE affiliate_links SET title=$2,url=$3,published=$4 WHERE id=$1
      RETURNING id::text,title,url,published`,[req.params.id,req.body.title,safeUrl(req.body.url),req.body.published]);
    return result ?? fail(404,'affiliate_not_found');
  });
  route('GET','/api/admin/fraud',admin,null,null,()=>rows(pool,`
    SELECT profile_id,game_slug,count(*)::int AS pending
    FROM leaderboards WHERE NOT verified AND profile_id IS NOT NULL
      AND created_at>=now()-interval '24 hours'
    GROUP BY profile_id,game_slug HAVING count(*)>=5 ORDER BY pending DESC LIMIT 50`));
}
