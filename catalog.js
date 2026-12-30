import { showAvatar } from './avatars.mjs';
import { catalogTiles } from './roblox/catalog.mjs';
import { observePromotion, recordPromotion } from './roblox/metrics.mjs';
import offlineCatalog, { catalogPageSize, featuredSlugs } from './catalog-data.mjs';

const $ = id => document.getElementById(id);
const local = {
  read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const coverPaths = /* BUILT_COVER_PATHS */ {};
const partnerGames = (/* BUILT_PARTNER_GAMES */ []).map(game=>({...game,category:normalize(game.categoryName)}));
const knownGames = new Set(offlineCatalog.map(game => game.id));
const coverUrl = slug => Object.hasOwn(coverPaths,slug) ? coverPaths[slug] :
  knownGames.has(slug) ? '/art/'+slug+'.webp' : null;
const genres = new Map(offlineCatalog.map(game => [normalize(game.category), game.category]));
let robloxTiles = catalogTiles();
for (const game of robloxTiles) genres.set(game.category,game.categoryName);
let platform = '';
for (const game of partnerGames) genres.set(game.category,game.categoryName);
function combinedGames(nativeGames) {
  return [...nativeGames,...partnerGames,...robloxTiles].sort((a,b)=>a.title.localeCompare(b.title,'es',{numeric:true}));
}
const defaults = offlineCatalog.map(g => ({ slug: g.id, title: g.title, description: g.desc, category: normalize(g.category), url: g.url }));
const label = { all: 'Explora el catálogo', favorites: 'Tus favoritos', history: 'Tu historial', popular: 'Juegos populares', recent: 'Añadidos recientemente' };
let games = combinedGames(defaults), category = '', filter = 'all', favorites = new Set(local.read('nexus-favs', []));
const partnerFavorites = new Set(local.read('nexus-partner-favs', []));
const isFavorite = game => (game.provider ? partnerFavorites : favorites).has(game.slug);
let history = local.read('nexus-history', []), popularity = new Map(), api;
let busy = new Set();
let catalogPage = 1;

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function card(game) {
  const el = node('article', '', 'tile');
  const link = node('a');
  link.href = game.url;
  link.title = game.description;
  const figure = node('figure');
  const cover = game.provider ? game.cover : coverUrl(game.slug);
  function placeholder() {
    figure.classList.add('tile-placeholder');
    figure.replaceChildren(node('span',game.title.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()));
    figure.setAttribute('aria-hidden','true');
  }
  if(cover){
    const image = node('img');
    image.referrerPolicy = 'no-referrer'; image.alt = ''; image.loading = 'lazy'; image.decoding = 'async'; image.width = 512; image.height = 320;
    image.addEventListener('error',placeholder,{once:true});
    image.src = cover;
    figure.append(image);
  }else placeholder();
  const copy = node('div', '', 'tile-copy');
  const genre = genres.get(game.category) ?? 'Arcade';
  copy.append(node('small',game.platform==='roblox' ? genre+' · Roblox · 16+' : genre),node('h3',game.title));
  link.append(figure, copy);
  const button = node('button', isFavorite(game) ? '♥' : '♡', 'favorite-toggle');
  button.type = 'button';
  button.setAttribute('aria-label', 'Favorito: ' + game.title);
  button.setAttribute('aria-pressed', String(isFavorite(game)));
  button.disabled = busy.has(game.slug);
  button.onclick = async () => {
    if (busy.has(game.slug)) return;
    const remove = isFavorite(game);
    const selection = game.provider ? partnerFavorites : favorites;
    busy.add(game.slug); button.disabled = true;
    try {
      if (api && !game.provider) await api('/me/favorites/' + game.slug, { method: remove ? 'DELETE' : 'PUT' });
      if (remove) selection.delete(game.slug);
      else selection.add(game.slug);
      if (game.provider) local.write('nexus-partner-favs', [...selection]);
      else if (!api) local.write('nexus-favs', [...selection]);
      $('catalog-status').textContent = '';
    } catch { $('catalog-status').textContent = 'No se pudo actualizar el favorito.'; }
    finally {
      busy.delete(game.slug);
      if (filter === 'favorites' && remove && !isFavorite(game)) { render(); $('list-title').focus(); }
      else {
        const pressed = isFavorite(game);
        for (const control of document.querySelectorAll('.favorite-toggle')) {
          if (control.getAttribute('aria-label') !== button.getAttribute('aria-label')) continue;
          control.textContent = pressed ? '♥' : '♡';
          control.setAttribute('aria-pressed', String(pressed));
          control.disabled = false;
        }
      }
    }
  };
  el.append(link, button);
  return el;
}

function selectGames(query) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  let result = games.filter(game => {
    const terms = normalize([game.title, game.slug, game.description, game.provider, genres.get(game.category)].join(' '));
    return (!platform || (platform==='roblox' ? game.platform==='roblox' : game.platform!=='roblox')) && (!category || game.category === category) && words.every(word => terms.includes(word));
  });
  if (words.length) result.sort((a,b) => Number(normalize(b.title).startsWith(words[0])) - Number(normalize(a.title).startsWith(words[0])));
  if (filter === 'favorites') result = result.filter(isFavorite);
  if (filter === 'history') result = result.filter(game => history.includes(game.slug)).sort((a,b) => history.indexOf(a.slug) - history.indexOf(b.slug));
  if (filter === 'popular') result = result.filter(game => popularity.has(game.slug)).sort((a,b) => popularity.get(b.slug)-popularity.get(a.slug));
  if (filter === 'recent') result = result.filter(game => game.created_at).sort((a,b) => Date.parse(b.created_at)-Date.parse(a.created_at));
  return result;
}

function discoveryCard(game) {
  const link = node('a', null, 'discovery-cover');
  link.href = game.url;
  const cover = game.provider ? game.cover : coverUrl(game.slug);
  if (cover) {
    const image = node('img');
    image.referrerPolicy = 'no-referrer';
    image.src = cover;
    image.alt = '';
    image.width = 320;
    image.height = 180;
    image.decoding = 'async';
    image.loading = 'lazy';
    image.onerror = () => image.remove();
    link.append(image);
  }
  link.append(node('span', game.title));
  return link;
}

const spotlightSection = $('spotlight');
const spotlightCards = $('spotlight-games');
const feature = $('feature');
const featureImage = feature.querySelector('img');
const featureLink = feature.querySelector('.play-link');
const firstCover = {src: featureImage.getAttribute('src'), srcset: featureImage.srcset};
const featureTitle = $('hero-title');
const firstTitle = [...featureTitle.childNodes].map(child => child.cloneNode(true));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let featuredGames = [];
let featuredSlug = 'overdrive';
let spotlightSlugs = '';

function showFeatured(index) {
  const game = featuredGames[index];
  if (!game) return;
  featuredSlug = game.slug;
  const original = game.slug === 'overdrive';
  if (original) {
    featureImage.srcset = firstCover.srcset;
    featureTitle.replaceChildren(...firstTitle.map(child => child.cloneNode(true)));
  } else {
    featureImage.removeAttribute('srcset');
    featureTitle.textContent = game.title;
  }
  featureImage.src = original ? firstCover.src : game.provider ? game.cover : coverUrl(game.slug);
  featureLink.href = game.url;
  featureLink.dataset.robloxSlug = game.platform==='roblox' ? game.slug : '';
  if(game.platform==='roblox')observePromotion(feature,game.slug,'games-carousel');
  $('feature-position').textContent = `${index + 1} / ${featuredGames.length}`;
}

function renderSpotlightCards(index) {
  const ordered = [...featuredGames.slice(index + 1), ...featuredGames.slice(0, index)];
  const cards = ordered.slice(0, 4);
  const slugs = cards.map(game => game.slug).join(',');
  if (spotlightSlugs !== slugs) {
    spotlightSlugs = slugs;
    spotlightCards.replaceChildren(...cards.map(discoveryCard));
  }
  spotlightCards.hidden = !cards.length;
}

function advanceFeatured() {
  if (featuredGames.length < 2) return;
  const current = featuredGames.findIndex(game => game.slug === featuredSlug);
  const next = (current + 1) % featuredGames.length;
  showFeatured(next);
  renderSpotlightCards(next);
  if (!reducedMotion.matches) {
    featureImage.getAnimations().forEach(animation => animation.cancel());
    featureImage.animate([{opacity:.45,transform:'scale(1.035)'},{opacity:1,transform:'none'}], {duration:280,easing:'ease-out'});
  }
}

const popularStrip = $('popular-games');

function advancePopular() {
  const card = popularStrip.firstElementChild;
  const max = popularStrip.scrollWidth - popularStrip.clientWidth;
  if (!card || max <= 1) return;
  const gap = Number.parseFloat(getComputedStyle(popularStrip).columnGap) || 0;
  const stride = card.offsetWidth + gap;
  const cardsPerStep = Math.max(1, Math.floor(popularStrip.clientWidth / stride));
  const left = popularStrip.scrollLeft >= max - 1 ? 0 : Math.min(max, popularStrip.scrollLeft + cardsPerStep * stride);
  popularStrip.scrollTo({left, behavior:'smooth'});
}

function rotateWhileVisible(region, delay, advance) {
  let inView = false;
  let resumeAfter = 0;
  const postpone = () => { resumeAfter = Date.now() + delay * 2; };
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= .2;
  }, {threshold:.2});
  observer.observe(region);
  region.addEventListener('pointerdown', postpone, {passive:true});
  region.addEventListener('focusin', postpone);
  window.setInterval(() => {
    if (document.hidden || reducedMotion.matches || !inView || region.hidden ||
        Date.now() < resumeAfter || region.matches(':focus-within') ||
        (window.matchMedia('(hover: hover)').matches && region.matches(':hover'))) return;
    advance();
  }, delay);
}

rotateWhileVisible(spotlightSection, 6500, advanceFeatured);
const popularShelf = $('popular-shelf');
rotateWhileVisible(popularShelf, 5500, advancePopular);

function renderDiscovery(visible) {
  const spotlight = [...robloxTiles.filter(game=>game.promoted).map(game=>game.slug),...featuredSlugs].map(slug => games.find(game => game.slug === slug)).filter(Boolean);
  const recent = history.map(slug => games.find(game => game.slug === slug)).filter(Boolean).slice(0, 6);
  const popular = games.filter(game => popularity.get(game.slug) > 0)
    .sort((a, b) => popularity.get(b.slug) - popularity.get(a.slug)).slice(0, 8);
  const lead = games.find(game => game.slug === 'overdrive');
  featuredGames = [lead, ...spotlight].filter(game => game && (game.slug === 'overdrive' || (game.provider ? game.cover : coverUrl(game.slug))));
  const current = featuredGames.findIndex(game => game.slug === featuredSlug);
  if (current < 0) showFeatured(0);
  else {
    featureLink.href = featuredGames[current].url;
    $('feature-position').textContent = `${current + 1} / ${featuredGames.length}`;
  }
  $('feature-position').hidden = featuredGames.length < 2;
  spotlightSection.hidden = !visible || !featuredGames.length;
  feature.hidden = !featuredGames.length;
  renderSpotlightCards(Math.max(0,current));
  $('continue-playing').hidden = !visible || !recent.length;
  $('continue-games').replaceChildren(...recent.map(discoveryCard));
  popularShelf.hidden = !visible || !popular.length;
  popularStrip.replaceChildren(...popular.map(discoveryCard));
}

function render() {
  const query = $('search').value;
  const result = selectGames(query);
  const discovery = !query && !category && !platform && filter === 'all';
  renderDiscovery(discovery);
  $('list-title').textContent = query ? 'Resultados de búsqueda' : label[filter];
  $('count').textContent = result.length + (result.length === 1 ? ' juego' : ' juegos');
  const totalPages = Math.max(1,Math.ceil(result.length/catalogPageSize));
  catalogPage = Math.max(1,Math.min(catalogPage,totalPages));
  const start = (catalogPage-1)*catalogPageSize;
  const tiles = result.slice(start,start+catalogPageSize).map(card);
  $('game-pages').hidden = totalPages === 1;
  $('game-page-number').textContent = 'Página '+catalogPage+' de '+totalPages;
  $('game-page-previous').disabled = catalogPage === 1;
  $('game-page-next').disabled = catalogPage === totalPages;
  const creator=$('creator-tile');
  if(discovery && catalogPage === 1 && tiles.length && creator)tiles.splice(5,0,creator.content.cloneNode(true));
  $('games').replaceChildren(...tiles);
  $('games').setAttribute('aria-busy','false');
  if (!result.length) $('games').append(node('p', {
    history:'Tus partidas de este dispositivo aparecerán aquí.',
    favorites:'Marca un juego con el corazón para guardarlo.',
    popular:'Aún no hay suficientes partidas registradas.',
    recent: 'No hay juegos recientes para mostrar.',
  }[filter] ?? 'No encontramos juegos con esos filtros.', 'empty-message'));
}

function renderCategories() {
  $('categories').replaceChildren(...[['','Todos los juegos'], ...genres].map(([id,name]) => {
    const button = node('button', name);
    button.setAttribute('aria-pressed', String(category === id));
    button.onclick = () => { category = id; setFilter('all'); };
    return button;
  }));
}

function setFilter(value) {
  catalogPage = 1;
  filter = value;
  document.querySelectorAll('[data-filter]').forEach(button => {
    if (button.dataset.filter === value) button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  });
  if (value !== 'all') category = '';
  renderCategories(); render();
}

function menu(open) {
  $('sidebar').classList.toggle('open',open);
  $('menu').setAttribute('aria-expanded',String(open));
}
$('list-title').tabIndex = -1;
$('menu').onclick = () => menu(!$('sidebar').classList.contains('open'));
document.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => { category = ''; setFilter(button.dataset.filter); menu(false); });
$('browse-popular').onclick = () => { setFilter('popular'); $('list-title').focus(); };
$('search-form').onsubmit = event => { event.preventDefault(); if (filter !== 'all') setFilter('all'); $('list-title').focus(); };
const platformSelect=$('platform');
platformSelect.onchange=()=>{platform=platformSelect.value;catalogPage=1;render();};
featureLink.addEventListener('click',()=>{if(featureLink.dataset.robloxSlug)recordPromotion(featureLink.dataset.robloxSlug,'games-carousel','click');});
function turnCatalogPage(step) {
  catalogPage += step;
  render();
  $('list-title').focus();
}
$('game-page-previous').onclick = () => turnCatalogPage(-1);
$('game-page-next').onclick = () => turnCatalogPage(1);
$('search').oninput = () => {
  catalogPage = 1;
  if (filter !== 'all') setFilter('all');
  else render();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('sidebar').classList.contains('open')) { menu(false); $('menu').focus(); }
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.target.closest('input,textarea,[contenteditable]')) {
    event.preventDefault(); $('search').focus();
  }
});
function theme(value) {
  document.body.classList.toggle('light', value === 'light');
  document.body.classList.toggle('violet', value === 'violet');
  document.body.classList.toggle('aurora', value === 'aurora');
  $('theme').textContent = value === 'light' ? '☀' : '☾';
  $('theme').setAttribute('aria-pressed',String(value === 'light'));
}
theme(local.read('nexus-theme','dark'));
$('theme').onclick = async () => {
  const value = document.body.classList.contains('light') ? 'dark' : 'light';
  try {
    if(api)await api('/me/appearance',{method:'PUT',body:{theme:value}});
    theme(value);
    local.write('nexus-theme',value);
  }catch{$('catalog-status').textContent='No pudimos cambiar el tema de tu cuenta.';}
};

async function get(path) {
  const response = await fetch(path, { signal: AbortSignal.timeout(4500) });
  if (!response.ok) throw new Error('request_failed');
  return response.json();
}
let catalogRenderFrame = 0;
function scheduleCatalogRender() {
  if (catalogRenderFrame) return;
  catalogRenderFrame = requestAnimationFrame(() => {
    catalogRenderFrame = 0;
    render();
  });
}
get('/api/games').then(items => {
  if (!Array.isArray(items)) throw new Error('invalid_catalog');
  const urls=new Set(), slugs=new Set();
  games = combinedGames(items.filter(game => {
    if(!/^\/juegos\/[a-z0-9-]+\/$/.test(game.url)||urls.has(game.url)||slugs.has(game.slug))return false;
    urls.add(game.url);
    slugs.add(game.slug);
    return true;
  }));
  scheduleCatalogRender();
}).catch(()=>{});
get('/api/categories').then(items => { for (const {slug,name} of items) genres.set(slug,name); renderCategories(); }).catch(() => {});
get('/api/activity/popular').then(items => { popularity = new Map(items.map(row => [row.game_slug, Number(row.plays)])); if (filter === 'popular' || filter === 'all') scheduleCatalogRender(); }).catch(() => {});
import('/nexus-auth.mjs').then(async client => {
  if (!await client.session()) return;
  const [synced,profile]=await Promise.all([client.api('/me/favorites').catch(()=>[]),client.api('/me').catch(()=>null)]);
  if(profile?.portal_theme){theme(profile.portal_theme);local.write('nexus-theme',profile.portal_theme);}
  if(profile?.avatar){
    const portrait = document.createElement('img');
    showAvatar(portrait, profile.avatar, 32);
    document.querySelector('.profile-icon').replaceChildren(portrait);
  }
  favorites = new Set(synced.map(game => game.slug)); api = client.api; render();
  const records = await api('/me/sessions').catch(() => []);
  history = [...new Set([...records.map(entry => entry.game_slug), ...history])];
  render();
}).catch(() => {});
renderCategories();
render();

get('/api/roblox/config').then(items=>{
  if(!Array.isArray(items))return;
  const states=new Map(items.map(item=>[item.slug,item]));
  robloxTiles=catalogTiles().filter(game=>states.get(game.slug)?.published!==false).map(game=>({...game,promoted:states.get(game.slug)?.promoted ?? true})).sort((a,b)=>(states.get(a.slug)?.position??0)-(states.get(b.slug)?.position??0));
  games=games.filter(game=>game.platform!=='roblox').concat(robloxTiles).sort((a,b)=>a.title.localeCompare(b.title,'es',{numeric:true}));
  render();
}).catch(()=>{});

get('/api/partners').then(items => {
  const list = $('partners').querySelector('ul');
  for (const item of items) {
    const url = new URL(item.url);
    if (url.protocol !== 'https:' || url.username || url.password) continue;
    const link = node('a', item.title);
    link.href=url.href;link.rel='sponsored noopener noreferrer';link.target='_blank';
    link.append(' · Enlace de afiliado');
    const row=node('li');row.append(link);list.append(row);
  }
  $('partners').hidden=!list.children.length;
}).catch(()=>{});

