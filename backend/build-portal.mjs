import { gamePagePromotion } from '../game-page-promotion.mjs';
import { buildRoblox } from './build-roblox.mjs';
import { catalogTiles, robloxGames } from '../roblox/catalog.mjs';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import games, { catalogPageSize, featuredSlugs } from '../catalog-data.mjs';
import {categories,gameTips,categoryPath} from './game-discovery.mjs';
import { ecosystemNavigation } from './ecosystem.mjs';
import { partnerCatalog } from './partner-catalog.mjs';
import { adsenseVerification, publisherAdsTxt } from './adsense.mjs';

const root = new URL('../', import.meta.url);
const destination = new URL('public/', root);
const defaultOrigin = 'https://games.nexodistrito.lat';
const url = new URL(process.env.PUBLIC_SITE_ORIGIN || defaultOrigin);
if (url.protocol !== 'https:' || url.username || url.password) throw new Error('PUBLIC_SITE_ORIGIN must be an HTTPS origin');
const origin = url.origin;
const ecosystem = ecosystemNavigation(process.env, origin);
const adVerification = adsenseVerification(process.env, origin);
const importedPlaygamaGames = JSON.parse(await readFile(new URL('./playgama-catalog.json', import.meta.url), 'utf8'));
const importedGameMonetizeGames = JSON.parse(await readFile(new URL('./gamemonetize-catalog.json', import.meta.url), 'utf8'));
const externalGames = partnerCatalog(process.env, [...importedPlaygamaGames,...importedGameMonetizeGames]);
await rm(destination,{recursive:true,force:true});
await mkdir(destination,{recursive:true});
const assets = [
  'roblox','acerca','adsterra.mjs','admin','apoya','art','chat','chess-pro','cuenta','desafio','inicio','juegos','multiplayer','privacidad','rankings','tienda','terminos','zombie-siege',
  'avatars.mjs','sidebar-radio.mjs','creator-links.css','hub.css','ranking.mjs','ranking.css','controls.css','invite.html','ad-manager.mjs','ad-display.mjs','arena3d.js','catalog.js','catalog-data.mjs','classic.js','game.js','game-shell.mjs','game-shell.css',
  'game-arcade.mjs','kofi-widget.js','game-progress.mjs','save-2048.mjs','index.html','manifest.webmanifest','map.js','nexus.css','offline.html','overdrive.html',
  'partners.json','sponsor-links.mjs','popunder.mjs','list-pagination.mjs','pilot.mjs','pilot.css','page-ad.css','portal.css','privacy.mjs','pwa.mjs','style.css',
];
for (const asset of assets) await cp(new URL(asset,root),new URL(asset,destination),{recursive:true});
await cp(new URL('portal/nexo-common.js',import.meta.url),new URL('nexo-common.js',destination));
if (externalGames.length) await cp(new URL('colaboradores/',root),new URL('colaboradores/',destination),{recursive:true});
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

// Keep the public motion bundle self-contained for offline game sessions.
await build({
  entryPoints:[fileURLToPath(new URL('portal/game-motion.mjs',import.meta.url))],
  outfile:fileURLToPath(new URL('game-motion.mjs',destination)),
  bundle:true,minify:true,format:'esm',platform:'browser',target:'es2022',
});

const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
async function metadata(file,path,title,description,image,structured,extra='',pageOrigin=origin) {
  const target = new URL(file,destination);
  const source = (await readFile(target,'utf8'))
    .replace(/<title>[^<]*<\/title>/i,()=>`<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/i,()=>`<meta name="description" content="${escape(description)}">`);
  const canonical = escape(new URL(path,pageOrigin).href);
  const previewImage = escape(new URL(image,origin).href);
  const favicon = source.includes('rel="icon"') ? '' : '<link rel="icon" href="/art/nexo-icon.png">';
  const meta = `${favicon}<link rel="canonical" href="${canonical}"><meta property="og:locale" content="es_PE"><meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:image" content="${previewImage}"><meta property="og:url" content="${canonical}"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(structured).replaceAll('<','\\u003c')}</script>${extra}`;
  await writeFile(target,source.replace('</head>',meta+'</head>'));
}
await build({
  entryPoints:[fileURLToPath(new URL('classic-chess.mjs',import.meta.url))],
  outfile:fileURLToPath(new URL('chess-classic.mjs',destination)),
  bundle:true,minify:true,format:'esm',platform:'browser',target:'es2022',
});
await cp(new URL('node_modules/chess.js/LICENSE',import.meta.url),new URL('vendor/chessjs-LICENSE.txt',destination));
// A new page must never use the previous service worker's multiplayer protocol.
async function versionedAsset(path, dependencies = {}){
  let source = await readFile(new URL(path.slice(1),destination),'utf8');
  for (const [original,replacement] of Object.entries(dependencies))
    source = source.replaceAll(original,replacement);
  const digest = createHash('sha256').update(source).digest('hex').slice(0,12);
  const versioned = path.replace(/\.([^.]+)$/, '-' + digest + '.$1');
  await writeFile(new URL(versioned.slice(1),destination),source);
  return versioned;
}
const commonPortalScript = await versionedAsset('/nexo-common.js');
const roomClient = await versionedAsset('/chess-pro/online.mjs');
const roomDependencies = {'/chess-pro/online.mjs':roomClient};
const siegeArt = await versionedAsset('/zombie-siege/arena-art.mjs');
const lobbyAssets = {
  '/chess-pro/play.mjs': await versionedAsset('/chess-pro/play.mjs',roomDependencies),
  '/zombie-siege/style.css': await versionedAsset('/zombie-siege/style.css'),
  '/zombie-siege/game.js': await versionedAsset('/zombie-siege/game.js',{...roomDependencies,'./arena-art.mjs':siegeArt}),
  '/multiplayer/grid-play.mjs': await versionedAsset('/multiplayer/grid-play.mjs',roomDependencies),
  '/multiplayer/lobby.css': await versionedAsset('/multiplayer/lobby.css'),
  '/chess-pro/board.css': await versionedAsset('/chess-pro/board.css'),
  '/classic.js': await versionedAsset('/classic.js'),
  './sprint.mjs': await versionedAsset('/juegos/click-sprint/sprint.mjs'),
};
for (const file of ['zombie-siege/index.html','chess-pro/index.html','juegos/ajedrez-clasico/index.html','juegos/tres-en-raya/index.html','juegos/cuatro-en-linea/index.html','juegos/gomoku/index.html','juegos/click-sprint/index.html','juegos/2048/index.html','juegos/memoria/index.html']){
  const target = new URL(file,destination);
  let html = await readFile(target,'utf8');
  for(const [original,replacement] of Object.entries(lobbyAssets)) html = html.replaceAll(original,replacement);
  await writeFile(target,html);
}
// Version covers together with their catalog so a previous PWA cache can't show old art.
const covers = {};
for(const game of games){
  const path = 'art/'+game.id+'.webp';
  const bytes = await readFile(new URL(path,destination));
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0,12);
  const cover = path.replace('.webp','-'+digest+'.webp');
  await writeFile(new URL(cover,destination),bytes);
  covers[game.id] = '/'+cover;
}
const catalogData = await versionedAsset('/catalog-data.mjs');
const rankingStyle = await versionedAsset('/ranking.css');
const rankingScript = await versionedAsset('/ranking.mjs');
const partnerCoverFiles = new Set(externalGames.length ? await readdir(new URL('art/playgama/',destination)) : []);
const partnerPath = item => '/colaboradores/'+item.slug+'/';
const partnerCover = item => item.provider==='playgama' && partnerCoverFiles.has(item.slug+'.webp')
  ? '/art/playgama/'+item.slug+'.webp' : item.cover ?? null;
const playgamaGenres = {
  'plants-vs-zombies-fusion-edition':'Estrategia', 'age-of-heroes':'Estrategia',
  'rivals-fps-online-shooter':'Acción', 'hazmob-fps-online-shooter':'Acción',
  'bubble-shooter-tap--pop':'Lógica', '4-colors':'Lógica',
  '1-speed-escape-prison':'Arcade', 'moto-x3m':'Carreras',
  'grand-trade-miami-open-world-simulator':'Simulación', 'minni-family-home-play-house':'Simulación',
  'anime-lifting-simulator':'Simulación', 'sprunki-2c27-1':'Música', 'dead-land-survival':'Supervivencia',
  'piece-of-cake-merge--bake':'Lógica', 'tb-world':'Simulación', 'mahjong-classic':'Lógica',
  'chess-online-playing':'Estrategia', 'deadly-descent':'Carreras', 'idol-livestream-doll-dress-up':'Simulación',
  'hidden-object-clues-and-mysteries':'Lógica', 'sprunki-sandbox-ragdoll':'Simulación',
  'good-sort-master':'Lógica', 'mahjong-lines':'Lógica', 'master-chess':'Estrategia',
  'sprunki-world-online-rp--play-with-friends':'Simulación', 'numicolor':'Lógica',
  'aod--art-of-defense':'Estrategia', 'hedgies':'Simulación', 'soccer-random':'Deportes',
  'chess-online-multiplayer':'Estrategia', 'hidden-object-street-of-secrets':'Lógica',
  'my-town-home-family-playhouse':'Simulación', 'nuts-puzzle-sort-by-color':'Lógica',
  '1-black-slime-evolution':'Acción', 'build-an-aquapark':'Simulación', 'bubble-blast':'Lógica',
  'city-bus-simulator-driving-games':'Simulación', 'snake-2048-64be-1':'Arcade',
};
const partnerCategory = item => item.genre ?? (item.provider==='playgama' ? playgamaGenres[item.slug] ?? 'Arcade' : 'Arcade');
const partnerTiles = externalGames.map(item=>({
  slug:'partner-'+item.provider+'-'+item.slug, title:item.title, description:item.description,
  categoryName:partnerCategory(item),
  url:partnerPath(item), cover:partnerCover(item), provider:item.name,
}));
const avatarModule = await versionedAsset('/avatars.mjs');
const pilotModule = await versionedAsset('/pilot.mjs');
const pilotStyle = await versionedAsset('/pilot.css');
const catalog = await versionedAsset('/catalog.js',{
  './catalog-data.mjs':catalogData,
  './avatars.mjs':avatarModule,
  '/* BUILT_COVER_PATHS */ {}':JSON.stringify(covers),
  '/* BUILT_PARTNER_GAMES */ []':JSON.stringify(partnerTiles),
});
const catalogStyle = await versionedAsset('/nexus.css');
const installScript = await versionedAsset('/pwa.mjs');
const radioScript = await versionedAsset('/sidebar-radio.mjs');
const adsterraScript = await versionedAsset('/adsterra.mjs');
const pageAdStyle = await versionedAsset('/page-ad.css');
const sponsorScript = await versionedAsset('/sponsor-links.mjs');
const popunderScript = await versionedAsset('/popunder.mjs',{'./sponsor-links.mjs':sponsorScript});
const displayScript = await versionedAsset('/ad-display.mjs',{'./adsterra.mjs':adsterraScript,'./sponsor-links.mjs':sponsorScript,'./popunder.mjs':popunderScript});
const controlsStyle = await versionedAsset('/controls.css');
const accountStyle = await versionedAsset('/cuenta/account.css');
const adminStyle = await versionedAsset('/admin/style.css');
const gameStyle = await versionedAsset('/game-shell.css');
const arcadeScript = await versionedAsset('/game-arcade.mjs');
const gameProgress = await versionedAsset('/game-progress.mjs');
const gameShell = await versionedAsset('/game-shell.mjs',{'./catalog-data.mjs':catalogData,'./ranking.mjs':rankingScript,'./game-arcade.mjs':arcadeScript,'./game-progress.mjs':gameProgress});
const home = new URL('index.html',destination);
await writeFile(home,(await readFile(home,'utf8')).replace('/catalog.js',catalog).replace('/sidebar-radio.mjs',radioScript).replace('/nexus.css',catalogStyle).replace('/pwa.mjs',installScript).replace('/ad-display.mjs',displayScript).replace('</head>',`<link rel="stylesheet" href="${controlsStyle}"><link rel="stylesheet" href="/roblox/style.css"></head>`));
const privacyPage = new URL('privacidad/index.html', destination);
await writeFile(privacyPage,(await readFile(privacyPage,'utf8')).replace('/ad-display.mjs',displayScript));
const hubStyle = await versionedAsset('/hub.css');
const chatStyle = await versionedAsset('/chat/chat.css');
const chatWidget = await versionedAsset('/chat/widgetbot.mjs');
const chatPage = new URL('chat/index.html',destination);
await writeFile(chatPage,(await readFile(chatPage,'utf8')).replace('/hub.css',hubStyle).replace('/chat/chat.css',chatStyle).replace('/chat/widgetbot.mjs',chatWidget)
  .replace('</head>',`<link rel="stylesheet" href="${controlsStyle}"></head>`));
await metadata('chat/index.html','/chat/','Chat de Shami Gameplays | Arcade Nexus',
  'Abre el servidor de Shami Gameplays en Discord desde Arcade Nexus.', '/art/shami-gameplays.webp',
  {'@context':'https://schema.org','@type':'WebPage',name:'Chat de Shami Gameplays',url:origin+'/chat/'});
for (const page of ['multiplayer', 'rankings', 'desafio']) {
  const file=new URL(page+'/index.html',destination);
  await writeFile(file,(await readFile(file,'utf8')).replace('/hub.css',hubStyle).replace('/ad-display.mjs',displayScript)
    .replace('</head>',page==='multiplayer' ? `<link rel="stylesheet" href="${controlsStyle}"></head>` : '</head>'));
}
for(const [path,title,description,image] of [
  ['multiplayer','Multijugador','Entra a una sala pública o invita a un amigo a jugar en Arcade Nexus.','/art/zombie-siege.webp'],
  ['desafio','Misiones diarias','Supera marcas verificadas de Arcade Nexus y gana Nexus Credits.','/art/2048.webp'],
]){
  const route='/'+path+'/';
  await metadata(path+'/index.html',route,title+' | Arcade Nexus',description,image,
    {'@context':'https://schema.org','@type':'WebPage',name:title,url:origin+route});
}
const rankingPage = await versionedAsset('/rankings/page.mjs',{'/catalog-data.mjs':catalogData,'/ranking.mjs':rankingScript,
  '/* RANKING_COVERS */ {}':JSON.stringify(covers)});
const rankingsDocument = new URL('rankings/index.html',destination);
await writeFile(rankingsDocument,(await readFile(rankingsDocument,'utf8'))
  .replace('/rankings/page.mjs',rankingPage).replace('/ranking.css',rankingStyle).replace('/controls.css',controlsStyle));
await metadata('rankings/index.html','/rankings/','Rankings | Arcade Nexus','Clasificaciones verificadas por juego.', '/art/overdrive-hero.webp',
  {'@context':'https://schema.org','@type':'CollectionPage',name:'Rankings de Arcade Nexus',url:origin+'/rankings/'});
const storePage = new URL('tienda/index.html',destination);
const storeStyle = await versionedAsset('/tienda/store.css');
const storeScript = await versionedAsset('/tienda/store.mjs',{'../avatars.mjs':avatarModule,'../pilot.mjs':pilotModule});
await writeFile(storePage,(await readFile(storePage,'utf8')).replace('/tienda/store.mjs',storeScript).replace('/tienda/store.css',storeStyle).replace('/pilot.css',pilotStyle).replace('/controls.css',controlsStyle));
await metadata('tienda/index.html','/tienda/','Nexus Store | Arcade Nexus','Avatares, skins y mejoras de práctica con Nexus Credits.', '/art/overdrive-hero.webp',
  {'@context':'https://schema.org','@type':'CollectionPage',name:'Nexus Store',url:origin+'/tienda/'});
const districtOrigin = 'https://nexodistrito.lat';
const districtTitle = 'NexoDistrito | Juegos gratis, anime, manga y noticias';
const districtDescription = 'Juega gratis en Arcade Nexus, descubre anime, explora manga y manhwa, y consulta noticias y guías de videojuegos.';
await metadata('inicio/index.html','/',districtTitle,districtDescription,'/art/overdrive-hero.webp',
  {'@context':'https://schema.org','@type':'WebSite',name:'NexoDistrito',url:districtOrigin+'/',inLanguage:'es'},'',districtOrigin);
await buildRoblox({destination,origin,metadata});
const arcadeTitle = 'Juegos en Línea Gratis sin Descargar | NexoDistrito';
const arcadeDescription = 'Juega en línea gratis y sin descargar en NexoDistrito. Explora minijuegos, juegos de lógica, estrategia, arcade y supervivencia directamente desde tu navegador.';
await metadata('index.html','/',arcadeTitle,arcadeDescription,'/art/overdrive-hero.webp',
  {'@context':'https://schema.org','@type':'WebSite',name:'NexoDistrito Games',alternateName:'Arcade Nexus',url:origin+'/',inLanguage:'es'},adVerification?.meta);
const sellerRecords = publisherAdsTxt(adVerification,origin);
if (sellerRecords) await writeFile(new URL('ads.txt',destination),sellerRecords);
const gameSearchDescriptions = {
  sudoku:'Juega Sudoku online gratis desde tu navegador. Completa filas, columnas y bloques de 3 × 3 sin repetir números y practica tu razonamiento lógico.',
  buscaminas:'Juega Buscaminas online gratis sin descargar. Descubre las casillas seguras, interpreta las pistas numéricas y marca las minas del tablero.',
  '2048':'Juega 2048 online gratis. Desliza y combina fichas del mismo valor para alcanzar 2048 y continúa tu tablero desde el mismo navegador.',
  'ajedrez-clasico':'Juega ajedrez clásico online gratis desde el navegador. Desarrolla tus piezas, protege al rey y busca el jaque mate.',
  snake:'Juega Snake online gratis sin descargar. Recoge frutas, evita los bordes y tu propia cola, y practica en distintas velocidades.',
};
for (const game of games) {
  const media = '/art/'+game.id+'.webp';
  const searchDescription = gameSearchDescriptions[game.id] ?? game.desc;
  await metadata('juegos/'+game.id+'/index.html',game.url,game.title+' - Juega online gratis | NexoDistrito',searchDescription,media,
    {'@context':'https://schema.org','@type':'VideoGame',name:game.title,description:searchDescription,
      url:origin+game.url,image:origin+media,genre:game.category,gamePlatform:'Web browser',isAccessibleForFree:true},
    `<link rel="stylesheet" href="${gameStyle}"><link rel="stylesheet" href="${controlsStyle}"><link rel="stylesheet" href="${rankingStyle}"><meta name="theme-color" content="#11111b">`);
  const location = new URL('juegos/'+game.id+'/index.html',destination);
  const source = await readFile(location,'utf8');
  await writeFile(location,source.replace('</body>',`<section class="game-display-ad" data-ad-slot="module-display" aria-label="Publicidad" hidden></section><script type="module" src="${gameShell}"></script><script type="module" src="${displayScript}"></script></body>`));
}
const categoryFor = game => categories.find(category => category.name === game.category);
const gameList = entries => '<ul>' + entries.map(game =>
  '<li><a href="' + game.url + '">' + escape(game.title) + '</a> — ' + escape(game.desc) + '</li>'
).join('') + '</ul>';
const listPaginationScript = await versionedAsset('/list-pagination.mjs');
const paginateList = (markup, length, size, heading) => length <= size ? markup :
  `<div data-list-page-size="${size}">${markup}<nav class="list-pagination" aria-labelledby="${heading}" hidden>
    <button type="button">Anterior</button><span role="status"></span><button type="button">Siguiente</button>
  </nav></div><script type="module" src="${listPaginationScript}"></script>`;
const partnerDiscoveryCategories = [
  {slug:'carreras',name:'Carreras',description:'Explora juegos de carreras online: supera obstáculos, controla la velocidad y mejora tus tiempos desde el navegador.'},
  {slug:'accion',name:'Acción',description:'Descubre juegos de acción online y pon a prueba tus reflejos en desafíos de combate y habilidad.'},
  {slug:'simulacion',name:'Simulación',description:'Explora juegos de simulación online, desde conducir vehículos hasta gestionar mundos virtuales.'},
  {slug:'deportes',name:'Deportes',description:'Encuentra juegos de deportes online y practica tus habilidades en desafíos deportivos desde el navegador.'},
].filter(category => externalGames.some(item => item.mode==='embed' && partnerCategory(item)===category.name));
const defenseCategory = {
  slug:'defensa-de-torres',name:'Defensa de torres',
  description:'Juega a juegos de defensa de torres online gratis. En Core Defense Overdrive construye y fusiona torres para detener oleadas; en Zombie Siege combina barricadas y armas a distancia para defender tu carril.',
  gameIds:['overdrive','zombie-siege'],
  guide:'Empieza por proteger los puntos donde los enemigos permanecen más tiempo al alcance de tus defensas. Reserva recursos para reforzar los tramos débiles entre oleadas. En Overdrive puedes fusionar torres del mismo tipo y nivel; en Zombie Siege debes equilibrar las barricadas con las armas laterales.',
};
const discoveryCategories = [...categories,...partnerDiscoveryCategories,...(defenseCategory.gameIds.every(id=>games.some(game=>game.id===id))?[defenseCategory]:[])];
const editorialLinks = '<nav aria-label="Recursos de videojuegos"><h2>Guías y noticias</h2><ul><li><a href="https://wikigames.nexodistrito.lat/">Guías de videojuegos en WikiGames</a></li><li><a href="https://news.nexodistrito.lat/">Noticias de NexoDistrito</a></li></ul></nav>';
const categoryLinks = discoveryCategories.map(category =>
  '<li><a href="' + categoryPath(category) + '">' + escape(category.name) + '</a></li>'
).join('');
for (const game of games) {
  const category = categoryFor(game);
  const tips = gameTips[game.id];
  if (!category || !tips) throw new Error('Missing editorial content for ' + game.id);
  const related = games.filter(candidate => candidate.id !== game.id && candidate.category === game.category);
  const more = related.length ? '<h2 id="related-games-title" tabindex="-1">Juegos relacionados</h2>' + paginateList(gameList(related),related.length,3,'related-games-title') : '';
  const entry = new URL('juegos/'+game.id+'/index.html',destination);
  const html = await readFile(entry,'utf8');
  const section = '<section class="game-tips" aria-labelledby="game-tips"><h2 id="game-tips">Consejos para jugar</h2><ol>' +
    tips.map(tip => '<li>'+escape(tip)+'</li>').join('') + '</ol><p><a href="' +
    categoryPath(category) + '">Explorar juegos de ' + escape(category.name.toLowerCase()) + '</a></p>' + more + editorialLinks + '</section>';
  await writeFile(entry,html.replace('</main>',section+'</main>'));
}
for (const category of discoveryCategories) {
  const path = categoryPath(category);
  const ownEntries = games.filter(game => category.gameIds ? category.gameIds.includes(game.id) : game.category === category.name);
  const partnerEntries = externalGames.filter(item => item.mode==='embed' && partnerCategory(item)===category.name);
  const entries = [...ownEntries,...partnerEntries.map(item=>({url:partnerPath(item),title:item.title,desc:item.description}))];
  const title = 'Juegos de ' + category.name.toLowerCase() + ' gratis';
  const file = path.slice(1)+'index.html';
  await mkdir(new URL(path.slice(1),destination),{recursive:true});
  await writeFile(new URL(file,destination),`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} | Arcade Nexus</title>
<meta name="description" content="${escape(category.description)}"><link rel="stylesheet" href="/portal.css"></head>
<body><main class="page"><nav aria-label="Ruta"><a href="/">Arcade Nexus</a> › ${escape(category.name)}</nav>
<h1 id="category-games-title" tabindex="-1">${escape(title)}</h1><p>${escape(category.description)}</p>${paginateList(gameList(entries),entries.length,12,"category-games-title")}
${category.guide?`<section><h2>Cómo jugar a juegos de ${escape(category.name.toLowerCase())}</h2><p>${escape(category.guide)}</p></section>`:""}
<nav aria-label="Otras categorías"><h2>Más categorías</h2><ul>${categoryLinks}</ul></nav></main><script defer src="/kofi-widget.js"></script></body></html>`);
  await metadata(file,path,title+' online | NexoDistrito',category.description,(ownEntries.length?'/art/'+ownEntries[0].id+'.webp':partnerCover(partnerEntries[0])??'/art/overdrive-hero.webp'),{
    '@context':'https://schema.org','@type':'CollectionPage',name:title,url:origin+path,
    description:category.description,
    breadcrumb:{'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'Arcade Nexus',item:origin+'/'},
      {'@type':'ListItem',position:2,name:category.name,item:origin+path},
    ]},
    mainEntity:{'@type':'ItemList',numberOfItems:entries.length,itemListElement:entries.map((game,index)=>({
      '@type':'ListItem',position:index+1,name:game.title,url:new URL(game.url,origin).href,
    }))},
  });
}

const partnerStyle = externalGames.length ? await versionedAsset('/colaboradores/style.css') : '';
const partnerPlayer = externalGames.length ? await versionedAsset('/colaboradores/play.mjs') : '';
function partnerCards() {
  return externalGames.map(item => {
    const cover = partnerCover(item);
    return `<li><a class="partner-card" href="${partnerPath(item)}">
      ${cover?`<img src="${escape(cover)}" width="640" height="360" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`:''}
      <div class="partner-card-copy"><span>${escape(partnerCategory(item))}</span><strong>${escape(item.title)}</strong>
      <span class="partner-card-action">${item.mode==='embed'?'Jugar':'Ver juego'} <span aria-hidden="true">→</span></span></div>
    </a></li>`;
  }).join('');
}
const portal = new URL('index.html', destination);
const portalHtml = await readFile(portal, 'utf8');
await writeFile(portal, portalHtml.replace('<!-- ecosystem-navigation -->', ecosystem));
for (const file of ['overdrive.html','chess-pro/index.html','zombie-siege/index.html','offline.html']) {
  const route = new URL(file,destination);
  const html = await readFile(route,'utf8');
  await writeFile(route,html.replace('</head>','<meta name="robots" content="noindex"></head>'));
}
for (const file of ['cuenta/index.html','admin/index.html','chess-pro/index.html','zombie-siege/index.html','overdrive.html']){
  const route = new URL(file,destination);
  const html = await readFile(route,'utf8');
  await writeFile(route,html.replace('/cuenta/account.css',accountStyle).replace('/pilot.css',pilotStyle).replace('/admin/style.css',adminStyle)
    .replace('</head>',`<link rel="stylesheet" href="${controlsStyle}"></head>`));
}
if (externalGames.length) {
  const layout = (title,description,contents,frameOrigin='',showKofi=false) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${escape(title)} | Arcade Nexus</title>
<meta name="description" content="${escape(description)}"><link rel="stylesheet" href="/portal.css">
${frameOrigin?`<link rel="stylesheet" href="${gameStyle}">`:''}<link rel="stylesheet" href="${partnerStyle}"><link rel="stylesheet" href="${controlsStyle}">
${frameOrigin?`<meta http-equiv="Content-Security-Policy" content="frame-src ${frameOrigin}; object-src 'none'; base-uri 'none'">`:''}</head><body${frameOrigin?' class="partner-play"':''}><main class="${frameOrigin?'page nexus-play-page partner-workspace':'page partner-page'}">
${contents}</main>${showKofi?'<script defer src="/kofi-widget.js"></script>':''}</body></html>`;
  const title = 'Juegos asociados';
  const description = 'Descubre juegos online de editores asociados en NexoDistrito. Explora carreras, acción, estrategia y otros géneros disponibles en el catálogo.';
  await writeFile(new URL('colaboradores/index.html',destination),layout(title,description,
    `<a href="/">← Arcade Nexus</a><h1 id="partner-games-title" tabindex="-1">${title}</h1>${paginateList(`<ul class="partner-list">${partnerCards()}</ul>`,externalGames.length,catalogPageSize,"partner-games-title")}<nav aria-label="Categorías de juegos"><h2>Explorar por categoría</h2><ul>${categoryLinks}</ul></nav>`,'',true));
  await metadata('colaboradores/index.html','/colaboradores/','Juegos Online de Editores Asociados | NexoDistrito',description,'/art/overdrive-hero.webp',
    {'@context':'https://schema.org','@type':'CollectionPage',name:title,url:origin+'/colaboradores/'});
  for (const item of externalGames) {
    const path = partnerPath(item);
    const embedded = item.mode==='embed';
    const discoveryCategory = discoveryCategories.find(category => category.name===partnerCategory(item));
    const categoryLink = discoveryCategory ? `<p><a href="${categoryPath(discoveryCategory)}">Más juegos de ${escape(discoveryCategory.name.toLowerCase())} online</a></p>` : '';
    const title = escape(item.title);
    const description = escape(item.description);
    const related = externalGames.filter(game=>game!==item && game.provider===item.provider && game.mode==='embed')
      .sort((a,b)=>Number(partnerCategory(b)===partnerCategory(item))-Number(partnerCategory(a)===partnerCategory(item)))
      .slice(0,12);
    const contents = embedded ? `<header class="partner-site-header">
  <a class="partner-site-brand" href="/" aria-label="Arcade Nexus">✦ <span>Arcade Nexus</span></a>
  <nav class="nexo-account" data-nexo-account aria-label="Cuenta"></nav>
</header>
<div class="partner-consent-host" data-nexo-consent-host></div>
<section class="partner-player">
  <header class="partner-toolbar">
    <a class="partner-back" href="/#games">← Todos los juegos</a>
    <h1>${title}</h1>
    <button id="partner-fullscreen" type="button" hidden aria-pressed="false">Pantalla completa</button>
  </header>
  <section class="partner-stage" aria-label="Reproductor de ${title}" data-provider="${item.provider}"
    data-game="${item.slug}" data-title="${title}" data-url="${escape(item.url)}">
      <p id="partner-status" role="status">Este juego usa un reproductor externo que puede mostrar anuncios.</p>
      <button id="partner-load" type="button">Cargar juego</button>
    <div id="partner-frame"></div>
    <noscript><p>El reproductor requiere JavaScript.</p></noscript>
  </section>
</section>
<section class="game-tips partner-info" aria-label="Información del juego">
  <h2>Sobre el juego</h2><p class="partner-game-description">${description}</p>${categoryLink}<p class="partner-attribution">Juego integrado y atribuido a ${escape(item.name)}.</p>
  ${related.length?`<h2 id="partner-related-title" tabindex="-1">Juegos relacionados</h2>${paginateList(`<ul>${related.map(game=>`<li><a href="${partnerPath(game)}">${escape(game.title)}</a></li>`).join('')}</ul>`,related.length,3,"partner-related-title")}`:''}
</section>
<script type="module" src="${partnerPlayer}"></script>`
    : `<a href="/#games">← Catálogo de juegos</a><h1>${title}</h1><p>${description}</p>
<section class="partner-panel" data-provider="${item.provider}" data-game="${item.slug}" aria-label="${item.name}">
<p>Este juego no está disponible dentro de Arcade Nexus.</p>
<p class="partner-attribution">Ficha atribuida a ${escape(item.name)}.</p></section>`;
    await mkdir(new URL(path.slice(1),destination),{recursive:true});
    const file = path.slice(1)+'index.html';
    await writeFile(new URL(file,destination),layout(item.title,item.description,contents,embedded?new URL(item.url).origin:''));
    const image = partnerCover(item) ?? '/art/overdrive-hero.webp';
    await metadata(file,path,item.title+(embedded?' - Juega online | NexoDistrito':' - Información del juego | NexoDistrito'),item.description,image,
      {'@context':'https://schema.org','@type':'VideoGame',name:item.title,description:item.description,
       url:origin+path,image:new URL(image,origin).href,gamePlatform:'Web browser'});
  }
}
const supportPage = new URL('apoya/index.html',destination);
const supportMarkup = await readFile(supportPage,'utf8');
const yapeQr = new URL('art/yape-cobro.png',destination);
let yapeSection = '';
try {
  const png = await readFile(yapeQr);
  if(!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw new Error('El QR de Yape debe ser PNG.');
  yapeSection = `<article class="support-card"><h3>Yape · Perú</h3>
  <p>Escanea el QR con Yape y elige un monto en soles. Verifica el nombre del destinatario antes de confirmar.</p>
  <details><summary>Mostrar QR de Yape</summary>
  <img class="yape-qr" src="/art/yape-cobro.png" width="220" height="220" loading="lazy" alt="QR de pago de Shami Gameplays en Yape">
  <p><a href="/art/yape-cobro.png" download>Guardar QR</a></p></details></article>`;
} catch(error) {
  if(error.code!=='ENOENT')throw error;
}
await writeFile(supportPage,supportMarkup.replace('<!-- yape-support -->',yapeSection));

const creatorStyle = await versionedAsset('/creator-links.css');
const creatorProfiles = [
  ['Facebook','https://www.facebook.com/ShamiGameplays'],
  ['Instagram','https://www.instagram.com/shamigameplays/'],
  ['TikTok','https://www.tiktok.com/@shamigameplays?lang=en'],
  ['Twitch','https://www.twitch.tv/elfenix999/clips?range=all'],
  ['YouTube','https://www.youtube.com/@shamigameplays9'],
];
const creatorAnchors = creatorProfiles.map(([name,url])=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('');
const creatorLinks = `<footer class="creator-footer">
  <div class="creator-footer-brand"><img src="/art/shami-gameplays.webp" width="42" height="42" loading="lazy" alt=""><div><strong>Shami Gameplays</strong><span>Guías, clips y directos</span></div></div>
  <nav class="creator-links" aria-label="Redes de Shami Gameplays">${creatorAnchors}</nav>
</footer>`;
const creatorCard = `<article class="creator-tile" aria-label="Shami Gameplays">
  <figure><img src="/art/shami-gameplays.webp" width="480" height="480" loading="lazy" alt="Logo de Shami Gameplays"></figure>
  <div><h3>Shami Gameplays</h3><nav aria-label="Canales de Shami Gameplays">${creatorAnchors}</nav></div>
</article>`;
const creatorTile = `<template id="creator-tile">${creatorCard}</template>`;
const initialGames = [...games.map(game=>({
  slug:game.id, title:game.title, url:game.url, categoryName:game.category, cover:covers[game.id],
})),...partnerTiles,...catalogTiles()].sort((a,b)=>a.title.localeCompare(b.title,'es',{numeric:true}));
const coverImage = (game, priority = false) => game.cover
  ? `<img src="${escape(game.cover)}" alt="" width="512" height="320" ${priority ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer">` : '';
const initialTiles = initialGames.slice(0,catalogPageSize).map(game=>`<article class="tile"><a href="${escape(game.url)}">
  <figure>${coverImage(game)}</figure><div class="tile-copy">
  <small>${escape(game.categoryName)}</small>
  <h3>${escape(game.title)}</h3></div></a></article>`);
initialTiles.splice(5,0,creatorCard);
const initialSpotlight = [...robloxGames.map(game=>game.slug),...featuredSlugs].map(slug=>initialGames.find(game=>game.slug===slug)).filter(Boolean).slice(0,4)
  .map((game,index)=>`<a class="discovery-cover" href="${escape(game.url)}">${coverImage(game,index===0)}<span>${escape(game.title)}</span></a>`).join('');
const initialChips = ['Todos los juegos',...new Set([...games.map(game=>game.category),...partnerTiles.map(game=>game.categoryName)])]
  .map((title,i)=>`<button type="button" aria-pressed="${i===0}">${escape(title)}</button>`).join('');
const gamingPages = ['index.html','multiplayer/index.html','rankings/index.html','desafio/index.html','tienda/index.html',
  ...games.map(game=>'juegos/'+game.id+'/index.html'),
  ...discoveryCategories.map(category=>categoryPath(category).slice(1)+'index.html'),
  ...(externalGames.length ? ['colaboradores/index.html'] : [])];
for (const path of gamingPages) {
  const file = new URL(path,destination);
  const html = await readFile(file,'utf8');
  let updated = html.replace('<!-- creator-tile -->',creatorTile)
    .replace('<!-- initial-spotlight -->',initialSpotlight).replace('<!-- initial-chips -->',initialChips)
    .replace('<!-- initial-catalog -->',initialTiles.join(''))
    .replace('<!-- catalog-editorial -->',`<section aria-labelledby="catalog-editorial-title"><h2 id="catalog-editorial-title">Descubre juegos en línea sin descargar</h2><p>Elige un juego del catálogo y abre su ficha para empezar. En NexoDistrito encontrarás clásicos como Sudoku y Buscaminas, además de juegos originales como Core Defense Overdrive.</p><details><summary>Explorar juegos por género</summary><ul>${categoryLinks}</ul></details><details><summary>Todos los juegos propios de NexoDistrito</summary><ul>${games.map(game=>`<li><a href="${escape(game.url)}">${escape(game.title)}</a></li>`).join("")}</ul></details><details><summary>Juegos oficiales de Roblox · 16+</summary><a href="/roblox/">Catálogo de Roblox</a><ul>${robloxGames.map(game=>`<li><a href="${game.url}">${escape(game.title)}</a></li>`).join('')}</ul></details><details><summary>¿Necesito instalar los juegos?</summary><p>Los juegos de navegador se ejecutan aquí. Las experiencias de Roblox requieren su aplicación y una cuenta apta.</p></details><details><summary>¿Dónde encuentro instrucciones para jugar?</summary><p>Las fichas de nuestros juegos incluyen consejos y enlaces a otros títulos relacionados.</p></details></section>`)
    .replace('</main>',(path.startsWith('juegos/')?'':creatorLinks)+'</main>')
    .replace('</head>',`<link rel="stylesheet" href="${creatorStyle}"></head>`);
  if (path.startsWith('juegos/')) updated = updated.replaceAll('<a href="/privacidad/">Privacidad</a>','');
  await writeFile(file,updated);
}
const standaloneGamePages = new Set(['overdrive.html','chess-pro/index.html','zombie-siege/index.html']);
async function installSharedUi(directory) {
  for (const entry of await readdir(directory,{withFileTypes:true})) {
    const target = new URL(entry.name+(entry.isDirectory()?'/':''),directory);
    if (entry.isDirectory()) {
      await installSharedUi(target);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    const relativePath = target.pathname.slice(new URL(destination).pathname.length);
    let html = await readFile(target,'utf8');
    let changed = false;
    if (!relativePath.startsWith('inicio/')) {
      const hasSlot = /data-ad-slot="(?:home-feed|module-display)"/.test(html);
      const slot = hasSlot ? '' : '<section class="game-page-ad" data-ad-slot="module-display" aria-label="Publicidad" hidden></section>';
      const script = html.includes(displayScript) ? '' : `<script type="module" src="${displayScript}"></script>`;
      const promotion = gamePagePromotion(relativePath.startsWith('juegos/') ? 'manga' : 'anime');
      const insert = hasSlot ? '' : slot + promotion;
      if (hasSlot) html = html.replace(/(<section[^>]*data-ad-slot="(?:home-feed|module-display)"[^>]*><\/section>)/,'$1'+promotion);
      html = html.replace('</head>',`<link rel="stylesheet" href="${pageAdStyle}"></head>`);
      html = html.includes('</main>') ? html.replace('</main>',insert+'</main>') : html.replace('</body>',insert+'</body>');
      html = html.replace('</body>',script+'</body>');
      changed = true;
    }
    if (standaloneGamePages.has(relativePath)) {
      if (!html.includes('nexo-common.js')) {
        html = html.replace('</head>',`<script defer src="${commonPortalScript}"></script></head>`);
      }
      await writeFile(target,html);
      continue;
    }
    if (!html.includes('nexo-common.js')) {
      html = html.replace('</head>','<script defer src="/nexo-common.js?v=5"></script></head>');
      changed = true;
    }
    if (!html.includes('data-nexo-account') && relativePath !== 'cuenta/index.html') {
      if (/<header\b/i.test(html)) {
        html = html.replace(/<\/header>/i,'<nav class="nexo-account" data-nexo-account aria-label="Cuenta"></nav></header>');
      } else {
        html = html.replace(/<body\b[^>]*>/i,'$&<header class="nexo-account-header"><nav class="nexo-account" data-nexo-account aria-label="Cuenta"></nav></header>');
      }
      changed = true;
    }
    if (html.includes('/nexo-common.js?v=5')) {
      html = html.replaceAll('/nexo-common.js?v=5', commonPortalScript);
      changed = true;
    }
    if (changed) await writeFile(target,html);
  }
}
await installSharedUi(destination);
const urls = ['/','/roblox/',...robloxGames.map(game=>game.url),...(externalGames.length?['/colaboradores/',...externalGames.map(x=>'/colaboradores/'+x.slug+'/')]:[]),...discoveryCategories.map(categoryPath),...games.map(game=>game.url),'/acerca/','/desafio/','/rankings/','/tienda/','/multiplayer/','/chat/','/privacidad/','/terminos/'];
const pilotNoIndex = process.env.PUBLIC_ROBOTS_NOINDEX==='1';
async function writeCrawlFiles(directory, siteOrigin, paths) {
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    [...new Set(paths)].map(path=>'<url><loc>'+escape(new URL(path,siteOrigin).href)+'</loc></url>').join('')+'</urlset>';
  const robots = 'User-agent: *\n'+(siteOrigin===districtOrigin?'Allow: /identity/ecosystem-session/$\n':'')+'Allow: /api/v1/anime/\nAllow: /api/games\nAllow: /api/categories\nAllow: /api/activity/popular\nAllow: /api/partners$\nDisallow: /api/\nDisallow: /identity/\nDisallow: /admin/\nDisallow: /cuenta/\n'+
    (pilotNoIndex?'':'Sitemap: '+siteOrigin+'/sitemap.xml\n');
  await writeFile(new URL(directory+'sitemap.xml',destination),xml);
  await writeFile(new URL(directory+'robots.txt',destination),robots);
}
await writeCrawlFiles('',origin,urls);
// Keep the existing submitted sitemap intact; supplemental disjoint maps
// let Search Console report discovery separately for each catalog segment.
const ownGamePaths = games.map(game=>game.url);
const partnerGamePaths = externalGames.map(item=>partnerPath(item));
const segmented = [
  ['sitemap-roblox.xml',['/roblox/',...robloxGames.map(game=>game.url)]],
  ['sitemap-juegos-propios.xml',ownGamePaths],
  ['sitemap-colaboradores.xml',partnerGamePaths],
  ['sitemap-categorias.xml',discoveryCategories.map(categoryPath)],
];
for (const [filename,paths] of segmented) {
  if (!paths.length) continue;
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    [...new Set(paths)].map(path=>'<url><loc>'+escape(new URL(path,origin).href)+'</loc></url>').join('')+'</urlset>';
  await writeFile(new URL(filename,destination),xml);
}
if (!pilotNoIndex) {
  const robotsFile = new URL('robots.txt',destination);
  const robots = await readFile(robotsFile,'utf8');
  await writeFile(robotsFile,robots+segmented.filter(([,paths])=>paths.length).map(([filename])=>'Sitemap: '+origin+'/'+filename+'\n').join(''));
}
await writeCrawlFiles('inicio/',districtOrigin,['/']);
if(pilotNoIndex){
  for(const file of [...new Set([...urls.map(path=>path.slice(1)+'index.html'),...gamingPages,'inicio/index.html','apoya/index.html','admin/index.html','cuenta/index.html','invite.html','overdrive.html','chess-pro/index.html','zombie-siege/index.html'])]){
    const target=new URL(file,destination);
    const html=await readFile(target,'utf8');
    if(!html.includes('name="robots"'))await writeFile(target,html.replace('</head>','<meta name="robots" content="noindex"></head>'));
  }
}

const districtHome = new URL('inicio/index.html',destination);
const districtStyle = await versionedAsset('/inicio/inicio.css');
const districtInstall = await versionedAsset('/inicio/install.mjs');
await writeFile(districtHome,(await readFile(districtHome,'utf8'))
  .replace('/inicio/inicio.css',districtStyle).replace('/inicio/install.mjs',districtInstall).replace('/sponsor-links.mjs',sponsorScript));
const districtPaths = ['/','/roblox/style.css','/roblox/catalog.mjs','/roblox/promotions.mjs','/roblox/metrics.mjs',districtStyle,districtInstall,sponsorScript,'/inicio/manifest.webmanifest',
  '/art/icon-192.png','/art/icon-512.png','/inicio/anime.webp','/inicio/manga.webp',
  '/inicio/noticias.webp','/art/overdrive-hero.webp','/art/chess-pro.webp',commonPortalScript];
const districtHash = createHash('sha256');
for (const path of districtPaths) districtHash.update(await readFile(path==='/'?districtHome:new URL(path.slice(1),destination)));
const districtWorker = new URL('inicio/worker.js',destination);
const districtTemplate = await readFile(districtWorker,'utf8');
districtHash.update(districtTemplate);
await writeFile(districtWorker,districtTemplate.replace('__VERSION__',districtHash.digest('hex').slice(0,16))
  .replace('__PUBLIC_PATHS__',JSON.stringify(districtPaths)));

const offline = ['/','/roblox/','/roblox/style.css','/roblox/catalog.mjs','/roblox/metrics.mjs','/roblox/client.mjs',...robloxGames.map(game=>game.url),...(partnerStyle?[partnerStyle,...externalGames.map(partnerCover).filter(cover => cover?.startsWith('/'))]:[]),...discoveryCategories.map(categoryPath), '/offline.html','/rankings/',rankingPage,'/desafio/','/desafio/missions.mjs','/controls.css','/overdrive.html','/chess-pro/','/zombie-siege/',commonPortalScript,
  '/chess-classic.mjs',roomClient,...Object.values(lobbyAssets),'/multiplayer/grid.css','/multiplayer/grid-rules.mjs','/chess-pro/rules.mjs',...(await readdir(new URL('chess-pro/art/',root))).map(file=>'/chess-pro/art/'+file),
  siegeArt,'/arena3d.js','/vendor/three.module.js',
  catalog,catalogData,listPaginationScript,'/catalog-data.mjs','/classic.js','/game.js','/map.js','/manifest.webmanifest','/portal.css',
  radioScript,creatorStyle,hubStyle,catalogStyle,pageAdStyle,displayScript,adsterraScript,sponsorScript,avatarModule,controlsStyle,gameStyle,rankingStyle,installScript,'/privacy.mjs','/ad-manager.mjs','/style.css',gameShell,gameProgress,'/game-motion.mjs',rankingScript,'/juegos/click-sprint/sprint.css',arcadeScript,'/save-2048.mjs','/juegos/circuito-lunar/play.mjs','/juegos/circuito-lunar/engine.mjs',
  '/juegos/umbral-de-sal/style.css','/juegos/umbral-de-sal/play.mjs','/juegos/umbral-de-sal/engine.mjs',
  '/juegos/ruta-de-carga/style.css','/juegos/ruta-de-carga/play.mjs','/juegos/ruta-de-carga/maps.mjs',
  '/juegos/pulso-orbital/style.css','/juegos/pulso-orbital/play.mjs',...games.map(game=>game.url),...Object.values(covers),'/art/overdrive-hero-small.webp','/art/overdrive-hero.webp','/art/icon-192.png','/art/icon-512.png','/art/nexo-icon.png'];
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

