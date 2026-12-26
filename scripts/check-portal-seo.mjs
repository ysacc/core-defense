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
const pages = ['/', '/juegos/sudoku/', '/juegos/buscaminas/', '/juegos/2048/', '/juegos/ajedrez-clasico/', '/juegos/snake/', '/categorias/logica/'];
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
  const expected = path.startsWith('/juegos/') ? 'VideoGame' : path.startsWith('/categorias/') ? 'CollectionPage' : 'WebSite';
  assert.ok(schemas.some(schema=>schema['@type']===expected), 'Missing schema '+expected+': '+path);
  console.log('SEO OK:', path);
}
console.log('SEO regression checks passed for '+pages.length+' pages.');
