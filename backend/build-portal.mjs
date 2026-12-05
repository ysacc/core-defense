import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import games from '../catalog-data.mjs';
import { ecosystemNavigation } from './ecosystem.mjs';
import { adsenseVerification } from './adsense.mjs';

const root = new URL('../', import.meta.url);
const destination = new URL('public/', root);
const defaultOrigin = 'https://core-defense-pied.vercel.app';
const url = new URL(process.env.PUBLIC_SITE_ORIGIN || defaultOrigin);
if (url.protocol !== 'https:' || url.username || url.password) throw new Error('PUBLIC_SITE_ORIGIN must be an HTTPS origin');
const origin = url.origin;
const ecosystem = ecosystemNavigation(process.env, origin);
const adVerification = adsenseVerification(process.env, origin);
await rm(destination,{recursive:true,force:true});
await mkdir(destination,{recursive:true});
const assets = [
  'acerca','admin','art','chess-pro','cuenta','desafio','juegos','privacidad','terminos','zombie-siege',
  'ad-manager.mjs','arena3d.js','catalog.js','catalog-data.mjs','classic.js','game.js','game-shell.mjs','game-shell.css',
  'game-arcade.mjs','save-2048.mjs','index.html','manifest.webmanifest','map.js','nexus.css','offline.html','overdrive.html',
  'partners.json','portal.css','privacy.mjs','pwa.mjs','style.css',
];
for (const asset of assets) await cp(new URL(asset,root),new URL(asset,destination),{recursive:true});
const three = new URL('./node_modules/three/',import.meta.url);
await mkdir(new URL('vendor/',destination));
for (const file of ['three.module.js']) {
  await cp(new URL('build/'+file,three),new URL('vendor/'+file,destination));
}
await cp(new URL('LICENSE',three),new URL('vendor/three-LICENSE.txt',destination));
await build({
  absWorkingDir:fileURLToPath(new URL('./',import.meta.url)),
  entryPoints: {
    'nexus-account':'portal/account.mjs',
    'nexus-auth':'portal/auth-client.mjs',
    'nexus-admin':'portal/admin.mjs',
  },
  outdir:fileURLToPath(destination),outExtension:{'.js':'.mjs'},
  bundle:true,minify:true,splitting:true,format:'esm',platform:'browser',target:'es2022',
  define: { 'process.env.PUBLIC_NEON_AUTH_URL': JSON.stringify(process.env.PUBLIC_NEON_AUTH_URL || '') },
});

const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
async function metadata(file,path,title,description,image,structured,extra='') {
  const target = new URL(file,destination);
  const source = await readFile(target,'utf8');
  const meta = `<link rel="canonical" href="${origin}${path}"><meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:image" content="${origin}${image}"><meta property="og:url" content="${origin}${path}"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(structured).replaceAll('<','\\u003c')}</script>${extra}`;
  await writeFile(target,source.replace('</head>',meta+'</head>'));
}
await metadata('index.html','/','Arcade Nexus','15 videojuegos gratuitos de navegador.','/art/overdrive-hero.webp',
  {'@context':'https://schema.org','@type':'WebSite',name:'Arcade Nexus',url:origin+'/'},adVerification?.meta);
if (adVerification) await writeFile(new URL('ads.txt',destination),adVerification.adsTxt);
for (const game of games) {
  const media = '/art/'+game.id+'.webp';
  await metadata('juegos/'+game.id+'/index.html',game.url,game.title,game.desc,media,
    {'@context':'https://schema.org','@type':'VideoGame',name:game.title,description:game.desc,
      url:origin+game.url,image:origin+media,genre:game.category,gamePlatform:'Web browser',isAccessibleForFree:true},
    `<link rel="stylesheet" href="/game-shell.css"><meta name="theme-color" content="#11111b">`);
  const location = new URL('juegos/'+game.id+'/index.html',destination);
  const source = await readFile(location,'utf8');
  await writeFile(location,source.replace('</body>','<script type="module" src="/game-shell.mjs"></script></body>'));
}
const portal = new URL('index.html', destination);
const portalHtml = await readFile(portal, 'utf8');
await writeFile(portal, portalHtml.replace('<!-- ecosystem-navigation -->', ecosystem));
const urls = ['/',...games.map(game=>game.url),'/acerca/','/desafio/','/privacidad/','/terminos/'];
await writeFile(new URL('sitemap.xml',destination),
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  urls.map(path=>'<url><loc>'+origin+path+'</loc></url>').join('')+'</urlset>');
await writeFile(new URL('robots.txt',destination),'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nDisallow: /cuenta/\nSitemap: '+origin+'/sitemap.xml\n');

const offline = ['/', '/offline.html','/desafio/','/overdrive.html','/chess-pro/','/zombie-siege/',
  '/zombie-siege/game.js','/zombie-siege/style.css','/arena3d.js','/vendor/three.module.js',
  '/catalog.js','/catalog-data.mjs','/classic.js','/game.js','/map.js','/manifest.webmanifest','/portal.css',
  '/nexus.css','/pwa.mjs','/privacy.mjs','/ad-manager.mjs','/style.css','/game-shell.mjs','/game-shell.css','/game-arcade.mjs','/save-2048.mjs',
  ...games.map(game=>game.url),...(await readdir(new URL('art/',root))).map(file=>'/art/'+file)];
const resolved = (await Promise.all(offline.map(async path => {
  const file = path === '/overdrive' ? 'overdrive.html' : path.endsWith('/') ? path.slice(1)+'index.html' : path.slice(1);
  try { return [path,await readFile(new URL(file,destination))]; } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}))).filter(Boolean);
const hash = createHash('sha256');
const template = await readFile(new URL('sw.js',root),'utf8');
hash.update(template);
for (const [path, contents] of resolved) hash.update(path).update(contents);
await writeFile(new URL('sw.js',destination),template.replace('__VERSION__',hash.digest('hex').slice(0,16))
  .replace('__PUBLIC_PATHS__',JSON.stringify(resolved.map(([path])=>path))));
