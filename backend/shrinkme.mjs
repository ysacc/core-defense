import { one, rows, transaction } from './db.mjs';

const resources = [
  {slug:'frecuencia-cero-mp4',title:'Frecuencia Cero · corto MP4',destination:'https://anime.nexodistrito.lat/frecuencia-cero/capitulo-1.mp4'},
  {slug:'frecuencia-cero-manga',title:'Frecuencia Cero · manga original',destination:'https://manga.nexodistrito.lat/ficha/frecuencia-cero#capitulo'},
  {slug:'todavia-voy-a-llegar',title:'Todavía voy a llegar · novela ilustrada',destination:'https://manga.nexodistrito.lat/ficha/todavia-voy-a-llegar'},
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

export function installShrinkMe({pool,route,admin,slug,fail,token,fetcher=fetch}) {
  route('GET','/api/admin/shrinkme',admin,null,null,async(_req,reply)=>{
    reply.header('cache-control','private, no-store');
    const links = await rows(pool,'SELECT resource_slug,short_url FROM shrinkme_links');
    const bySlug = new Map(links.map(link=>[link.resource_slug,link.short_url]));
    return {configured:Boolean(token),resources:resources.map(resource=>({
      ...resource, shortUrl:bySlug.get(resource.slug) ?? null,
    }))};
  });
  route('POST','/api/admin/shrinkme/:resource',admin,{resource:slug},null,async(req,reply)=>{
    reply.header('cache-control','private, no-store');
    const resource = resources.find(item=>item.slug===req.params.resource);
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
