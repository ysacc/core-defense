import offlineCatalog from './catalog-data.mjs';
import { createRanking } from './ranking.mjs';

const $ = id => document.getElementById(id);
const local = {
  read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const coverPaths = /* BUILT_COVER_PATHS */ {};
const knownGames = new Set(offlineCatalog.map(game => game.id));
const coverUrl = slug => Object.hasOwn(coverPaths,slug) ? coverPaths[slug] :
  knownGames.has(slug) ? '/art/'+slug+'.webp' : null;
const genres = new Map(offlineCatalog.map(game => [normalize(game.category), game.category]));
const defaults = offlineCatalog.map(g => ({ slug: g.id, title: g.title, description: g.desc, category: normalize(g.category), url: g.url }));
const label = { all: 'Explora el catálogo', favorites: 'Tus favoritos', history: 'Tu historial', popular: 'Juegos populares', recent: 'Añadidos recientemente' };
let games = defaults, category = '', filter = 'all', favorites = new Set(local.read('nexus-favs', []));
let history = local.read('nexus-history', []), popularity = new Map(), api, catalogLive = false;
let busy = new Set();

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
  const cover = coverUrl(game.slug);
  function placeholder() {
    figure.classList.add('tile-placeholder');
    figure.replaceChildren(node('span',game.title.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()));
    figure.setAttribute('aria-hidden','true');
  }
  if(cover){
    const image = node('img');
    image.alt = ''; image.loading = 'lazy'; image.decoding = 'async'; image.width = 512; image.height = 320;
    image.addEventListener('error',placeholder,{once:true});
    image.src = cover;
    figure.append(image);
  }else placeholder();
  const copy = node('div', '', 'tile-copy');
  copy.append(node('small', genres.get(game.category) ?? 'Arcade'), node('h3', game.title));
  link.append(figure, copy);
  const button = node('button', favorites.has(game.slug) ? '♥' : '♡', 'favorite-toggle');
  button.type = 'button';
  button.setAttribute('aria-label', 'Favorito: ' + game.title);
  button.setAttribute('aria-pressed', String(favorites.has(game.slug)));
  button.disabled = busy.has(game.slug);
  button.onclick = async () => {
    if (busy.has(game.slug)) return;
    const remove = favorites.has(game.slug);
    busy.add(game.slug); button.disabled = true;
    try {
      if (api) await api('/me/favorites/' + game.slug, { method: remove ? 'DELETE' : 'PUT' });
      if (remove) favorites.delete(game.slug);
      else favorites.add(game.slug);
      if (!api) local.write('nexus-favs', [...favorites]);
      $('catalog-status').textContent = '';
    } catch { $('catalog-status').textContent = 'No se pudo actualizar el favorito.'; }
    finally {
      busy.delete(game.slug);
      if (filter === 'favorites' && remove && !favorites.has(game.slug)) { render(); $('list-title').focus(); }
      else {
        const pressed = favorites.has(game.slug);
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
    const terms = normalize([game.title, game.slug, game.description, genres.get(game.category)].join(' '));
    return (!category || game.category === category) && words.every(word => terms.includes(word));
  });
  if (words.length) result.sort((a,b) => Number(normalize(b.title).startsWith(words[0])) - Number(normalize(a.title).startsWith(words[0])));
  if (filter === 'favorites') result = result.filter(game => favorites.has(game.slug));
  if (filter === 'history') result = result.filter(game => history.includes(game.slug)).sort((a,b) => history.indexOf(a.slug) - history.indexOf(b.slug));
  if (filter === 'popular') result = result.filter(game => popularity.has(game.slug)).sort((a,b) => popularity.get(b.slug)-popularity.get(a.slug));
  if (filter === 'recent') result = result.filter(game => game.created_at).sort((a,b) => Date.parse(b.created_at)-Date.parse(a.created_at));
  return result;
}

function render() {
  const query = $('search').value;
  const result = selectGames(query);
  $('feature').hidden = Boolean(query || category || filter !== 'all') || !games.some(game => game.slug === 'overdrive');
  $('list-title').textContent = query ? 'Resultados de búsqueda' : label[filter];
  $('count').textContent = result.length + (result.length === 1 ? ' juego' : ' juegos');
  $('games').replaceChildren(...result.map(card));
  $('games').setAttribute('aria-busy','false');
  if (!result.length) $('games').append(node('p', {
    history:'Tus partidas de este dispositivo aparecerán aquí.',
    favorites:'Marca un juego con el corazón para guardarlo.',
    popular:'Aún no hay suficientes partidas registradas.',
    recent: catalogLive ? 'Aún no hay fechas de publicación disponibles.' : 'Las fechas de publicación requieren conexión.',
  }[filter] ?? 'No encontramos juegos con esos filtros.', 'empty-message'));
  const last = games.find(game => game.slug === history[0]);
  const suggestions = last ? games.filter(game => game.slug !== last.slug && game.category === last.category).slice(0,4) : [];
  $('recommendations').hidden = !suggestions.length || Boolean(query || category || filter !== 'all');
  $('related').replaceChildren(...suggestions.map(game=>{
    const row=node('li'), link=node('a',game.title);
    link.href=game.url;
    row.append(link);
    return row;
  }));
}

const rankingSelect = $('ranking-game');
const updateRanking = createRanking($('ranking-results'));
const requestedRanking = new URL(location.href).searchParams.get('ranking');
function populateRanking(){
  const previous=rankingSelect.value;
  const selected=games.find(game=>game.slug===(previous||requestedRanking))?.slug ?? games[0]?.slug;
  rankingSelect.replaceChildren(...games.map(game=>{
    const option=node('option',game.title);
    option.value=game.slug;
    return option;
  }));
  rankingSelect.disabled=!selected;
  if(selected){
    rankingSelect.value=selected;
    if(selected!==previous)void updateRanking(selected);
  }else $('ranking-results').textContent='Todavía no hay juegos publicados.';
}
rankingSelect.onchange=()=>void updateRanking(rankingSelect.value);
$('ranking-jump').onclick=()=>menu(false);
populateRanking();

function renderCategories() {
  $('categories').replaceChildren(...[['','Todos los juegos'], ...genres].map(([id,name]) => {
    const button = node('button', name);
    button.setAttribute('aria-pressed', String(category === id));
    button.onclick = () => { category = id; setFilter('all'); };
    return button;
  }));
}

function setFilter(value) {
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
$('search-form').onsubmit = event => { event.preventDefault(); if (filter !== 'all') setFilter('all'); $('list-title').focus(); };
$('search').oninput = () => { if(filter !== 'all') setFilter('all'); else render(); };
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('sidebar').classList.contains('open')) { menu(false); $('menu').focus(); }
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.target.closest('input,textarea,[contenteditable]')) {
    event.preventDefault(); $('search').focus();
  }
});
function theme(value) {
  document.body.classList.toggle('light', value === 'light');
  document.body.classList.toggle('violet', value === 'violet');
  $('theme').textContent = value === 'light' ? '☀' : '☾';
  $('theme').setAttribute('aria-pressed',String(value === 'light'));
}
theme(local.read('nexus-theme','dark'));
$('theme').onclick = () => { const value = document.body.classList.contains('light') ? 'dark' : 'light'; theme(value); local.write('nexus-theme',value); };

async function get(path) {
  const response = await fetch(path, { signal: AbortSignal.timeout(4500) });
  if (!response.ok) throw new Error('request_failed');
  return response.json();
}
get('/api/games').then(items => {
  if (!Array.isArray(items)) throw new Error('invalid_catalog');
  const urls=new Set(), slugs=new Set();
  games = items.filter(game => {
    if(!/^\/juegos\/[a-z0-9-]+\/$/.test(game.url)||urls.has(game.url)||slugs.has(game.slug))return false;
    urls.add(game.url);
    slugs.add(game.slug);
    return true;
  });
  catalogLive = true; render(); populateRanking();
}).catch(() => { $('catalog-status').textContent = 'Catálogo local. Los cambios recientes requieren conexión.'; render(); });
get('/api/categories').then(items => { for (const {slug,name} of items) genres.set(slug,name); renderCategories(); }).catch(() => {});
get('/api/activity/popular').then(items => { popularity = new Map(items.map(row => [row.game_slug, Number(row.plays)])); if (filter === 'popular') render(); }).catch(() => {});
import('/nexus-auth.mjs').then(async client => {
  if (!await client.session()) return;
  const synced = await client.api('/me/favorites');
  favorites = new Set(synced.map(game => game.slug)); api = client.api; render();
  const records = await api('/me/sessions').catch(() => []);
  history = [...new Set([...records.map(entry => entry.game_slug), ...history])];
  render();
}).catch(() => {});
renderCategories();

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
