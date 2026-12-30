import { robloxGames } from '../roblox/catalog.mjs';
import { publicRoblox } from './roblox-public.mjs';
import { rows, transaction } from './db.mjs';

export function installRoblox({pool,route,admin,object,slug,boolean,fail}) {
  const fields='slug,published,promoted,position';
  const placements=['district-banner','games-carousel'];
  route('GET','/api/roblox/config',null,null,null,()=>rows(pool,`SELECT ${fields} FROM roblox_games ORDER BY position,slug`));
  route('GET','/api/roblox',null,null,null,async()=>{
    try{return await publicRoblox();}catch{return fail(503,'roblox_unavailable');}
  });
  route('GET','/api/admin/roblox',admin,null,null,async()=>{
    const states=await rows(pool,`SELECT ${fields} FROM roblox_games ORDER BY position,slug`);
    return states.map(state=>({title:robloxGames.find(game=>game.slug===state.slug)?.title,...state}));
  });
  route('PUT','/api/admin/roblox/:game',admin,{game:slug},object({published:boolean,promoted:boolean,position:{type:'integer',minimum:0,maximum:100}}),req=>transaction(pool,async db=>{
    if(!robloxGames.some(game=>game.slug===req.params.game))fail(404,'game_not_found');
    const result=await db.query(`UPDATE roblox_games SET published=$2,promoted=$3,position=$4,updated_at=now() WHERE slug=$1 RETURNING ${fields}`,[req.params.game,req.body.published,req.body.promoted,req.body.position]);
    await db.query('INSERT INTO admin_audit(actor,action,target) VALUES($1,$2,$3)',[req.profile,'roblox.update',req.params.game]);
    return result.rows[0];
  }));
  route('POST','/api/roblox/events',null,null,object({
    viewId:{type:'string',pattern:'^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$'},
    game:{enum:robloxGames.map(game=>game.slug)},placement:{enum:placements},event:{enum:['impression','click']},
  }),async(req,reply)=>{
    const allowed=new Set(['https://nexodistrito.lat','https://games.nexodistrito.lat']);
    if(req.headers.origin && !allowed.has(req.headers.origin) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(req.headers.origin))fail(403,'invalid_origin');
    const {viewId,game,placement,event}=req.body;
    const impression=event==='click' ? `AND EXISTS (SELECT 1 FROM roblox_promotion_events WHERE day=current_date AND view_id=$1 AND game_slug=$2 AND placement=$3 AND event='impression')` : '';
    await pool.query(`INSERT INTO roblox_promotion_events(view_id,game_slug,placement,event)
      SELECT $1,$2,$3,$4 FROM roblox_games WHERE slug=$2 AND published AND promoted ${impression} ON CONFLICT DO NOTHING`,[viewId,game,placement,event]);
    return reply.code(204).send();
  });
  route('GET','/api/admin/roblox-metrics',admin,null,null,()=>rows(pool,`
    SELECT game_slug,placement,count(*) FILTER(WHERE event='impression')::int AS impressions,
      count(*) FILTER(WHERE event='click')::int AS clicks,
      round(100.0*count(*) FILTER(WHERE event='click')/nullif(count(*) FILTER(WHERE event='impression'),0),2) AS ctr_percent
    FROM roblox_promotion_events WHERE day>=current_date-29 GROUP BY game_slug,placement ORDER BY game_slug,placement`));
}

