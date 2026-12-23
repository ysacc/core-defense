import { partnerProviders } from '../partner-providers.mjs';

const playgamaExportOrigins = {
  'snake-2048-64be-1': 'snake-2048.com',
  'deadly-descent': 'deadlydescent.net',
  'mr-racer-car-racing': 'mrracer.online',
};

// Provider overrides can outlive a catalog import. Keep removed horror titles out of both sources.
const removedHorrorGames = new Set([
  '99-nights-in-the-forest-horror-multiplayer',
  '99-nights-in-the-forest-with-noob-and-pro',
  'animal-clinic-anomaly',
  'backrooms-exit-protocol-0',
  'dead-land-survival',
  'imposter-3d-online-horror',
  'night-shift-rules',
  'plants-vs-zombies-fusion-nightmare',
  'zombie-space-episode-ii',
]);

export function partnerCatalog(env, imported = []) {
  if (env.PUBLIC_PARTNER_PILOT !== '1') return [];
  const input = JSON.parse(env.PUBLIC_PARTNER_GAMES || '[]');
  if (!Array.isArray(input) || input.length > 64) throw new Error('Se permiten hasta 64 juegos asociados.');
  const slugs = new Set();
  const records = [...input, ...imported.filter(game => !input.some(current => current?.slug === game.slug))];
  return records.filter(record => !removedHorrorGames.has(record?.slug)).map(record => {
    const {provider, slug, title, description, mode, url, sponsored=false, cover,genre} = record;
    if (!Object.hasOwn(partnerProviders,provider) || !/^[a-z0-9-]{1,45}$/.test(slug) ||
        slugs.has(slug) || typeof title!=='string' || !title.trim() || title.length>80 ||
        typeof description!=='string' || !description.trim() || description.length>230 ||
        typeof sponsored!=='boolean' || !['link','embed'].includes(mode) || typeof url!=='string' || url.length>1000) {
      throw new Error('Entrada de juegos asociados inválida.');
    }
    const vendor = partnerProviders[provider];
    const target = new URL(url);
    const brandedExport = provider==='playgama' && Object.hasOwn(playgamaExportOrigins, slug) &&
      target.hostname===playgamaExportOrigins[slug] && /^\/export\/?$/.test(target.pathname);
    const allowed = mode==='embed' ? brandedExport || (target.hostname===vendor.frame && vendor.path.test(target.pathname))
      : vendor.hosts.includes(target.hostname);
    if (target.protocol!=='https:' || target.username || target.password || target.port || !allowed) {
      throw new Error('Usa la URL oficial del proveedor.');
    }
    if (mode==='embed' && provider==='playgama' && !target.searchParams.get('clid')) {
      throw new Error('El iframe de Playgama debe incluir el clid de tu cuenta.');
    }
    slugs.add(slug);
    const image = typeof cover==='string' ? new URL(cover) : null;
    const coverAllowed = image && !image.username && !image.password && !image.port &&
      (provider==='playgama' && image.origin==='https://static.playgama.com' && image.pathname.startsWith('/p-img/pg/') ||
      provider==='gamemonetize' && image.origin==='https://img.gamemonetize.com' &&
       image.pathname===target.pathname.replace(/\/$/,'')+'/512x384.jpg' && !image.search && !image.hash);
    if(image && !coverAllowed)throw new Error('Usa una portada oficial del proveedor.');
    if(genre!==undefined && !['Arcade','Lógica','Estrategia','Supervivencia','Deportes','Carreras','Simulación','Acción','Música'].includes(genre))
      throw new Error('Categoría de juego asociada inválida.');
    return {provider,slug,title:title.trim(),description:description.trim(),mode,sponsored,url:target.href,name:vendor.name,...(image ? {cover:image.href} : {}),...(genre ? {genre} : {})};
  });
}
