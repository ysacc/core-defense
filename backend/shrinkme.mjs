import { createHash } from 'node:crypto';
import { one, rows, transaction } from './db.mjs';

const resources = [
  {slug:'frecuencia-cero-mp4',edition:'anime',ownership:'own',title:'Frecuencia Cero · corto MP4',destination:'https://anime.nexodistrito.lat/frecuencia-cero/capitulo-1.mp4'},
  {slug:'frecuencia-cero-manga',edition:'manga',ownership:'own',title:'Frecuencia Cero · manga original',destination:'https://manga.nexodistrito.lat/ficha/frecuencia-cero#capitulo'},
  {slug:'todavia-voy-a-llegar',edition:'manga',ownership:'own',title:'Todavía voy a llegar · novela ilustrada',destination:'https://manga.nexodistrito.lat/ficha/todavia-voy-a-llegar'},
];
const publicHosts = new Set(['shrinki.cc','shrinkme.click','shrinkme.io']);

function validatedShortUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && publicHosts.has(url.hostname) &&
        !url.username && !url.password && !url.port && !url.search && !url.hash &&
        /^\/[A-Za-z0-9_-]{1,100}\/?$/.test(url.pathname)) return url.href;
  } catch {}
  return null;
}

function publicDestination(value) {
  try {
    const url = new URL(value);
    const hostname = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(hostname) ||
        /\.(?:local|localhost|internal|test|invalid|example)$/.test(hostname) ||
        publicHosts.has(hostname.replace(/^www\./,''))) return null;
    return url.href;
  } catch {
    return null;
  }
}

const resourceFields = 'slug,title,destination,edition,ownership';

export function installShrinkMe({pool,route,admin,slug,object,text,boolean,fail,token,fetcher=fetch}) {
  route('GET','/api/admin/shrinkme',admin,null,null,async(_req,reply)=>{
    reply.header('cache-control','private, no-store');
    const [links,imported]=await Promise.all([
      rows(pool,'SELECT resource_slug,short_url FROM shrinkme_links'),
      rows(pool,`SELECT ${resourceFields} FROM shrinkme_resources ORDER BY title,slug`),
    ]);
    const bySlug = new Map(links.map(link=>[link.resource_slug,link.short_url]));
    return {configured:Boolean(token),resources:[...resources,...imported].map(resource=>({
      ...resource, shortUrl:bySlug.get(resource.slug) ?? null,
    }))};
  });
  route('POST','/api/admin/shrinkme/resources',admin,null,object({
    title:text(150),destination:text(2000),
    edition:{enum:['anime','manga','other']},ownership:{enum:['own','third-party']},authorized:boolean,
  }),async(req,reply)=>{
    reply.header('cache-control','private, no-store');
    const {title,edition,ownership,authorized}=req.body;
    const destination=publicDestination(req.body.destination);
    if(!destination)return fail(400,'shrinkme_invalid_destination');
    if(ownership==='third-party' && !authorized)return fail(400,'shrinkme_permission_required');

    const known=resources.find(item=>item.destination===destination);
    const id='imported-'+createHash('sha256').update(destination).digest('hex').slice(0,40);
    const resource=known ?? await one(pool,`INSERT INTO shrinkme_resources(slug,title,destination,edition,ownership)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT(destination) DO UPDATE SET destination=EXCLUDED.destination
      RETURNING ${resourceFields}`,[id,title.trim(),destination,edition,ownership]);
    const saved=await one(pool,'SELECT short_url FROM shrinkme_links WHERE resource_slug=$1',[resource.slug]);
    return {...resource,shortUrl:saved?.short_url ?? null};
  });
  route('POST','/api/admin/shrinkme/:resource',admin,{resource:slug},null,async(req,reply)=>{
    reply.header('cache-control','private, no-store');
    const resource = resources.find(item=>item.slug===req.params.resource) ??
      await one(pool,`SELECT ${resourceFields} FROM shrinkme_resources WHERE slug=$1`,[req.params.resource]);
    if (!resource) return fail(404,'shrinkme_resource_not_found');
    return transaction(pool,async db=>{
      await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',['nexo:shrinkme:'+resource.slug]);
      const existing = await one(db,'SELECT short_url FROM shrinkme_links WHERE resource_slug=$1',[resource.slug]);
      if (existing) return {shortUrl:existing.short_url};
      if (!token) return fail(409,'shrinkme_not_configured');

      const endpoint = new URL('https://shrinkme.io/api');
      endpoint.searchParams.set('api',token);
      endpoint.searchParams.set('url',resource.destination);
      let shortUrl;
      try {
        const response = await fetcher(endpoint,{headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6000)});
        if (response.ok) {
          const data = await response.json();
          if (data.status === 'success') shortUrl = validatedShortUrl(data.shortenedUrl);
        }
      } catch {}
      if (!shortUrl) return fail(502,'shrinkme_provider_error');

      await db.query('INSERT INTO shrinkme_links(resource_slug,short_url) VALUES($1,$2)',[resource.slug,shortUrl]);
      return {shortUrl};
    });
  });
}
