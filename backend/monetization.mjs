import { validAdsterraKey } from '../adsterra.mjs';
import { one, rows } from './db.mjs';

const publisherId = /^ca-pub-[0-9]{16}$/;
const slotId = /^[0-9]{1,20}$/;

export function displayConfig(env) {
  const publisher = env.ADSENSE_DISPLAY_CLIENT;
  return env.ADSENSE_DISPLAY_ENABLED === 'true' && publisherId.test(publisher ?? '') ? publisher : null;
}

export function adsterraConfig(env) {
  const compact = env.ADSTERRA_BANNER_300X250;
  const wide = env.ADSTERRA_BANNER_468X60;
  if (env.ADSTERRA_DISPLAY_ENABLED !== 'true' || !validAdsterraKey(compact)) return null;
  return { compact, wide: validAdsterraKey(wide) ? wide : null };
}

export function validDisplayPlacement(slug, provider, externalId) {
  return slug === 'home-feed' && (
    (provider === 'adsense' && slotId.test(externalId ?? '')) ||
    (provider === 'adsterra' && externalId === 'banner')
  );
}

export function installMonetization({pool,route,admin,audited,object,fail,publisher,adsterra}) {
  const date = {type:'string',pattern:'^\\d{4}-\\d{2}-\\d{2}$'};
  const count = {type:'integer',minimum:0,maximum:100000000};
  const fields = 'day::text AS day,revenue_cents,cost_cents,ad_impressions';
  route('GET','/api/ads/display',null,null,null,async()=>{
    if(!publisher && !adsterra)return {placement:null};
    const row=await one(pool,"SELECT provider,external_id FROM ad_placements WHERE slug='home-feed' AND enabled");
    if(!row || !validDisplayPlacement('home-feed',row.provider,row.external_id))return {placement:null};
    if(row.provider==='adsterra')return {placement:adsterra ? {name:'home-feed',provider:'adsterra',units:adsterra} : null};
    return {placement:publisher ? {name:'home-feed',publisher,slot:row.external_id} : null};
  });
  const configFields = 'enabled, monetag_weight AS "monetagWeight", adsterra_weight AS "adsterraWeight", cooldown_minutes AS "cooldownMinutes"';
  const readConfig = db => one(db,`SELECT ${configFields} FROM direct_selection_config WHERE singleton`);
  route('GET','/api/ads/direct-selection-config',null,null,null,async()=>{
    const config=await readConfig(pool);
    if(!config)fail(503,'configuration_unavailable');
    // Never combine selection-linked ads with an active AdSense display placement.
    const google=publisher && await one(pool,"SELECT 1 FROM ad_placements WHERE slug='home-feed' AND enabled AND provider='adsense'");
    return {...config,enabled:config.enabled && !google};
  });
  route('GET','/api/admin/direct-selection-config',admin,null,null,async()=>{
    const config=await readConfig(pool);
    if(!config)fail(503,'configuration_unavailable');
    return config;
  });
  const weight={type:'integer',minimum:0,maximum:100};
  audited('PUT','/api/admin/direct-selection-config',null,object({
    enabled:{type:'boolean'},monetagWeight:weight,adsterraWeight:weight,
    cooldownMinutes:{type:'integer',minimum:0,maximum:1440},
  }),'direct_selection.update',()=> 'global',async(db,req)=>{
    const {enabled,monetagWeight,adsterraWeight,cooldownMinutes}=req.body;
    if(monetagWeight+adsterraWeight!==100)fail(400,'weights_must_total_100');
    return one(db,`UPDATE direct_selection_config SET enabled=$1,monetag_weight=$2,adsterra_weight=$3,cooldown_minutes=$4,updated_at=now()
      WHERE singleton RETURNING ${configFields}`,[enabled,monetagWeight,adsterraWeight,cooldownMinutes]);
  });
  const recent = "day >= (now() AT TIME ZONE 'UTC')::date - 29 AND day <= (now() AT TIME ZONE 'UTC')::date";
  route('GET','/api/admin/monetization',admin,null,null,async()=>{
    const [totals,games]=await Promise.all([
      one(pool,`SELECT count(*)::int AS reported_days, sum(revenue_cents)::text AS revenue_cents,
        sum(cost_cents)::text AS cost_cents, sum(ad_impressions)::text AS ad_impressions,
        (SELECT count(*)::int FROM catalog_view_events WHERE ${recent}) AS catalog_views
        FROM daily_monetization_reports WHERE ${recent}`),
      rows(pool,`SELECT g.slug,g.title,count(*)::int AS starts,
        count(*) FILTER (WHERE s.ended_at-s.started_at BETWEEN interval '10 seconds' AND interval '4 hours')::int AS closes,
        round(avg(extract(epoch FROM s.ended_at-s.started_at)) FILTER
          (WHERE s.ended_at-s.started_at BETWEEN interval '10 seconds' AND interval '4 hours'))::int AS average_seconds
        FROM game_sessions s JOIN games g ON g.slug=s.game_slug
        WHERE s.profile_id IS NOT NULL AND s.started_at>=now()-interval '30 days'
        GROUP BY g.slug,g.title ORDER BY starts DESC,g.slug LIMIT 100`),
    ]);
    return {display_ready:Boolean(publisher || adsterra),totals,games};
  });
  route('GET','/api/admin/monetization-reports',admin,null,null,()=>rows(pool,`
    SELECT ${fields} FROM daily_monetization_reports ORDER BY day DESC LIMIT 90`));
  audited('PUT','/api/admin/monetization-reports/:day',{day:date},object({
    revenue_cents:count,cost_cents:count,ad_impressions:count,
  }),'monetization.report.update',req=>req.params.day,async(db,req)=>{
    const day=req.params.day;
    const timestamp=new Date(day+'T00:00:00.000Z');
    if(!Number.isFinite(timestamp.valueOf()) || timestamp.toISOString().slice(0,10)!==day ||
       day<'2000-01-01' || day>new Date().toISOString().slice(0,10))fail(400,'invalid_report_day');
    const {revenue_cents,cost_cents,ad_impressions}=req.body;
    if(revenue_cents>0 && ad_impressions===0)fail(400,'impressions_required');
    return one(db,`INSERT INTO daily_monetization_reports(day,revenue_cents,cost_cents,ad_impressions)
      VALUES($1,$2,$3,$4) ON CONFLICT(day) DO UPDATE SET revenue_cents=excluded.revenue_cents,
      cost_cents=excluded.cost_cents,ad_impressions=excluded.ad_impressions,updated_at=now()
      RETURNING ${fields}`,[day,revenue_cents,cost_cents,ad_impressions]);
  });
}
