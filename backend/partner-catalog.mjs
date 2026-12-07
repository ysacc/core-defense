import { partnerProviders } from '../partner-providers.mjs';

export function partnerCatalog(env) {
  if (env.PUBLIC_PARTNER_PILOT !== '1') return [];
  const input = JSON.parse(env.PUBLIC_PARTNER_GAMES || '[]');
  if (!Array.isArray(input) || input.length > 64) throw new Error('Se permiten hasta 64 juegos asociados.');
  const slugs = new Set();
  return input.map(record => {
    const {provider, slug, title, description, mode, url, sponsored=false} = record;
    if (!Object.hasOwn(partnerProviders,provider) || !/^[a-z0-9-]{1,45}$/.test(slug) ||
        slugs.has(slug) || typeof title!=='string' || !title.trim() || title.length>80 ||
        typeof description!=='string' || !description.trim() || description.length>230 ||
        typeof sponsored!=='boolean' || !['link','embed'].includes(mode) || typeof url!=='string' || url.length>1000) {
      throw new Error('Entrada de juegos asociados inválida.');
    }
    const vendor = partnerProviders[provider];
    const target = new URL(url);
    const snakeExport = provider==='playgama' && slug==='snake-2048-64be-1' && mode==='embed' &&
      target.hostname==='snake-2048.com' && /^\/export\/?$/.test(target.pathname);
    const allowed = mode==='embed' ? snakeExport || (target.hostname===vendor.frame && vendor.path.test(target.pathname))
      : vendor.hosts.includes(target.hostname);
    if (target.protocol!=='https:' || target.username || target.password || target.port || !allowed) {
      throw new Error('Usa la URL oficial del proveedor.');
    }
    if (mode==='embed' && provider==='playgama' && !target.searchParams.get('clid')) {
      throw new Error('El iframe de Playgama debe incluir el clid de tu cuenta.');
    }
    slugs.add(slug);
    return {provider,slug,title:title.trim(),description:description.trim(),mode,sponsored,url:target.href,name:vendor.name};
  });
}
