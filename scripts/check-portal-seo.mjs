import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../public/', import.meta.url);
const origin = 'https://games.nexodistrito.lat';
const read = path => readFile(new URL(path, root), 'utf8');
const sitemap = await read('sitemap.xml');
const robots = await read('robots.txt');
assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'), 'Missing games sitemap');
for (const path of ['/api/games','/api/categories','/api/activity/popular']) {
  assert.ok(robots.split(/\r?\n/).includes('Allow: '+path), 'Missing crawl allowance: '+path);
}
const requiredPages = ['/', '/roblox/', '/roblox/rivals-arena/', '/roblox/jardin-mutante/', '/roblox/tsunami-de-comida/', '/roblox/brainrot-egg-heist/', '/roblox/escape-rush/', '/juegos/sudoku/', '/juegos/buscaminas/', '/juegos/2048/', '/juegos/ajedrez-clasico/', '/juegos/snake/', '/categorias/logica/'];
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>new URL(match[1]));
assert.ok(urls.length > 0, 'Empty sitemap');
assert.equal(new Set(urls.map(url=>url.href)).size, urls.length, 'Duplicate sitemap URLs');
for (const url of urls) assert.equal(url.origin, origin, 'Unexpected sitemap origin');
const pages = urls.map(url=>url.pathname).filter(path=>path==='/' || /^\/(roblox|juegos|categorias|colaboradores)\//.test(path));
for (const path of requiredPages) assert.ok(pages.includes(path), 'Missing required page: '+path);
const descriptions = new Set();
for (const path of pages) {
  const html = await read(path.slice(1)+'index.html');
  const url = origin+path;
  assert.ok(sitemap.includes('<loc>'+url+'</loc>'), 'Missing sitemap entry: '+path);
  assert.ok(html.includes('<link rel="canonical" href="'+url+'">'), 'Incorrect canonical: '+path);
  assert.match(html, /<title>[^<]+<\/title>/i, 'Missing title: '+path);
  const description = html.match(/<meta name="description" content="([^"]+)">/i)?.[1];
  assert.ok(description, 'Missing description: '+path);
  assert.ok(!descriptions.has(description), 'Duplicate description: '+path);
  descriptions.add(description);
  assert.doesNotMatch(html, /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i, 'Unexpected noindex: '+path);
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match=>JSON.parse(match[1]));
  const expected = path.startsWith('/juegos/') || (path.startsWith('/roblox/') && path!=='/roblox/') || (path.startsWith('/colaboradores/') && path !== '/colaboradores/') ? 'VideoGame' : path.startsWith('/categorias/') || path === '/colaboradores/' || path === '/roblox/' ? 'CollectionPage' : 'WebSite';
  assert.ok(schemas.some(schema=>schema['@type']===expected), 'Missing schema '+expected+': '+path);
  console.log('SEO OK:', path);
}
console.log('SEO regression checks passed for '+pages.length+' pages.');

const pageSet = new Set(pages);
const graph = new Map();
for (const path of pages) {
  const html = await read(path.slice(1)+'index.html');
  const links = new Set();
  for (const match of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
    let target;
    try { target = new URL(match[1],origin+path); } catch { continue; }
    if (target.origin !== origin) continue;
    const route = target.pathname;
    if (pageSet.has(route)) links.add(route);
    else if (/^\/(roblox|juegos|categorias|colaboradores)\/[^.]*\/$/.test(route)) {
      try { await read(route.slice(1)+'index.html'); }
      catch { assert.fail('Broken catalog link: '+path+' -> '+route); }
    }
  }
  graph.set(path,links);
}
const visited = new Set(['/']);
const queue = ['/'];
for (let i=0;i<queue.length;i++) {
  for (const target of graph.get(queue[i])??[]) {
    if (!visited.has(target)) { visited.add(target); queue.push(target); }
  }
}
const unreachable = pages.filter(path=>!visited.has(path));
assert.deepEqual(unreachable,[], 'Catalog pages unreachable through static HTML links');
const originals = pages.filter(path=>path.startsWith('/juegos/'));
for (const path of originals) assert.ok(graph.get('/').has(path),'Missing direct homepage link: '+path);
console.log('Static link audit passed: '+visited.size+' reachable catalog pages.');

