function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const games=[
{title:'Core Defense: Overdrive',tag:'TOWER DEFENSE / ROGUELITE',desc:'Defiende el reactor, fusiona torres y supera minijuegos entre oleadas.',url:'./overdrive.html',accent:'#75e7ff',glow:'#155c75',art:'<path d="M20 100 Q80 10 125 95 T230 70" fill="none" stroke="#a9bc82" stroke-width="24"/><g fill="#73e8fa" stroke="#194756" stroke-width="5"><path d="M52 110 L52 55 83 42 114 55 114 110Z"/><path d="M149 95 L149 35 180 20 210 35 210 95Z"/></g><path d="M83 42 L83 8 103 8 103 49" fill="#e7ffff"/>'},
{title:'Zombie Siege',tag:'SUPERVIVENCIA / 3 JUGADORES',desc:'Compra defensas, bloquea zombis y supera a otros dos participantes.',url:'./zombie-siege/',accent:'#bbef7c',glow:'#345a34',art:'<g stroke="#9cae81" stroke-width="16"><path d="M12 40H238M12 80H238M12 120H238"/></g><g fill="#334d40" stroke="#bde98a" stroke-width="3"><rect x="35" y="23" width="28" height="33" rx="5"/><rect x="75" y="63" width="28" height="33" rx="5"/><rect x="40" y="103" width="28" height="33" rx="5"/></g><g fill="#9fca65" stroke="#374b2d" stroke-width="3"><circle cx="190" cy="40" r="12"/><circle cx="215" cy="80" r="12"/><circle cx="170" cy="120" r="12"/></g>'},
{title:'Chess Pro: Evolution',tag:'ESTRATEGIA / AJEDREZ',desc:'Ajedrez extendido con dragones, asesinos y magos. Desafía a la IA.',url:'./chess-pro/',accent:'#d6b3ff',glow:'#4e397a',art:'<g transform="translate(40 20) skewX(-18)"><rect width="160" height="125" rx="5" fill="#c3b3d5"/>'+Array.from({length:32},(_,i)=>'<rect x="'+((i%4)*40+(Math.floor(i/4)%2)*20)+'" y="'+Math.floor(i/4)*15.625+'" width="20" height="15.625" fill="#51406e"/>').join('')+'</g><text x="125" y="110" text-anchor="middle" font-size="105" fill="#f9ddb0" stroke="#71533c" stroke-width="1">♞</text>'}
];
games.forEach((g,i)=>{g.id=['overdrive','zombie-siege','chess-pro'][i];g.category=['Estrategia','Supervivencia','Estrategia'][i];g.url='/juegos/'+g.id+'/'});
games.push(...[{"id":"2048","title":"2048 Evolution","category":"Lógica","desc":"Combina fichas del mismo valor para llegar a 2048. Usa las flechas del teclado o los controles táctiles.","tag":"LÓGICA / CLÁSICOS","accent":"#f6bd72","glow":"#35435e","url":"/juegos/2048/","art":"<text x=\"125\" y=\"108\" text-anchor=\"middle\" font-size=\"85\" font-weight=\"bold\" fill=\"#f6bd72\">2048</text>"},{"id":"memoria","title":"Memoria Nexus","category":"Lógica","desc":"Encuentra las ocho parejas de símbolos con el menor número de intentos.","tag":"LÓGICA / CLÁSICOS","accent":"#d4a6ff","glow":"#35435e","url":"/juegos/memoria/","art":"<text x=\"125\" y=\"108\" text-anchor=\"middle\" font-size=\"85\" font-weight=\"bold\" fill=\"#d4a6ff\">◆</text>"},{"id":"tres-en-raya","title":"Tres en raya","category":"Estrategia","desc":"Forma una línea de tres X antes que la inteligencia artificial.","tag":"ESTRATEGIA / CLÁSICOS","accent":"#72e2bc","glow":"#35435e","url":"/juegos/tres-en-raya/","art":"<text x=\"125\" y=\"108\" text-anchor=\"middle\" font-size=\"85\" font-weight=\"bold\" fill=\"#72e2bc\">×○</text>"},{"id":"buscaminas","title":"Buscaminas","category":"Lógica","desc":"Descubre las casillas seguras y marca diez minas. Los números indican minas vecinas.","tag":"LÓGICA / CLÁSICOS","accent":"#f6a2a0","glow":"#35435e","url":"/juegos/buscaminas/","art":"<text x=\"125\" y=\"108\" text-anchor=\"middle\" font-size=\"85\" font-weight=\"bold\" fill=\"#f6a2a0\">⚑</text>"},{"id":"snake","title":"Snake Evolution","category":"Arcade","desc":"Recoge frutos, crece y evita chocar con los bordes o tu propio cuerpo. Usa las flechas o controles táctiles.","tag":"ARCADE / CLÁSICOS","accent":"#a9ed78","glow":"#35435e","url":"/juegos/snake/","art":"<text x=\"125\" y=\"108\" text-anchor=\"middle\" font-size=\"85\" font-weight=\"bold\" fill=\"#a9ed78\">▰</text>"}]);
games.push({"id":"sudoku","title":"Sudoku Nexus","category":"Lógica","desc":"Completa el tablero de 9 × 9 y mejora tu tiempo personal.","tag":"LÓGICA / CLÁSICOS","accent":"#9fcaff","glow":"#35435e","url":"/juegos/sudoku/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"65\" fill=\"#9fcaff\">123</text>"});
games.push(...[{"id":"block-puzzle","title":"Block Puzzle","category":"Lógica","desc":"Coloca piezas y completa filas y columnas.","tag":"LÓGICA / NEXUS","accent":"#ffc879","glow":"#35435e","url":"/juegos/block-puzzle/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"70\" fill=\"#ffc879\">▦</text>"},{"id":"solitaire","title":"Solitaire Pro","category":"Lógica","desc":"Ordena las cartas del as al rey.","tag":"LÓGICA / NEXUS","accent":"#84dfad","glow":"#35435e","url":"/juegos/solitaire/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"70\" fill=\"#84dfad\">♠</text>"},{"id":"merge-monsters","title":"Merge Monsters","category":"Lógica","desc":"Fusiona criaturas y consigue evoluciones.","tag":"LÓGICA / NEXUS","accent":"#c5a0ff","glow":"#35435e","url":"/juegos/merge-monsters/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"70\" fill=\"#c5a0ff\">◆</text>"},{"id":"idle-business","title":"Idle Business","category":"Estrategia","desc":"Compra negocios y aumenta tus ingresos virtuales.","tag":"ESTRATEGIA / NEXUS","accent":"#f5cc72","glow":"#35435e","url":"/juegos/idle-business/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"70\" fill=\"#f5cc72\">$</text>"},{"id":"word-search","title":"Word Search","category":"Lógica","desc":"Encuentra palabras ocultas en una cuadrícula.","tag":"LÓGICA / NEXUS","accent":"#79d8df","glow":"#35435e","url":"/juegos/word-search/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"70\" fill=\"#79d8df\">ABC</text>"},{"id":"space-survivor","title":"Space Survivor","category":"Arcade","desc":"Esquiva asteroides y supera tu récord.","tag":"ARCADE / NEXUS","accent":"#88b9ff","glow":"#35435e","url":"/juegos/space-survivor/","art":"<text x=\"125\" y=\"105\" text-anchor=\"middle\" font-size=\"70\" fill=\"#88b9ff\">✦</text>"}]);
let accountApi;
let favs=[];try{favs=JSON.parse(localStorage.getItem('nexus-favs')||'[]');if(!Array.isArray(favs))favs=[]}catch{}let cat='Todos',only=false;const $=id=>document.getElementById(id);function render(){const q=$('search').value.toLowerCase().trim();let list=games.filter(g=>(cat==='Todos'||g.category===cat)&&(!only||favs.includes(g.id))&&(g.title+' '+g.desc+' '+g.category).toLowerCase().includes(q));$('games').replaceChildren();$('count').textContent=list.length+' juegos';$('empty').hidden=!!list.length;$('list-title').textContent=only?'Tus favoritos':cat==='Todos'?'Explora todos los juegos':cat;for(const g of list){const card=document.createElement('article');card.className='card';card.style.setProperty('--accent',g.accent);card.style.setProperty('--glow',g.glow);const a=document.createElement('a');a.href=g.url;if(g.external){a.target='_blank';a.rel='noopener noreferrer'}a.innerHTML='<div class="art"><svg viewBox="0 0 250 155" aria-hidden="true">'+g.art+'</svg></div><div class="copy"><span class="tag">'+g.tag+'</span><h3>'+escapeHTML(g.title)+'</h3><p>'+escapeHTML(g.desc)+'</p></div>';const b=document.createElement('button');b.className='fav';b.textContent=favs.includes(g.id)?'♥':'♡';b.setAttribute('aria-label','Favorito: '+g.title);b.setAttribute('aria-pressed',String(favs.includes(g.id)));b.onclick = async () => {
  const remove = favs.includes(g.id);
  b.disabled = true;
  try {
    if (accountApi && !g.external) {
      await accountApi('/me/favorites/' + g.id, { method: remove ? 'DELETE' : 'PUT' });
    }
    favs = remove ? favs.filter(id => id !== g.id) : [...favs, g.id];
    if (!accountApi || g.external) {
      const local = JSON.parse(localStorage.getItem('nexus-favs') || '[]');
      const saved = Array.isArray(local) ? local : [];
      localStorage.setItem('nexus-favs', JSON.stringify(remove ? saved.filter(id => id !== g.id) : [...new Set([...saved, g.id])]));
    }
    $('catalog-status').textContent = '';
  } catch {
    $('catalog-status').textContent = 'No se pudo guardar el favorito.';
  }
  render();
};card.append(a,b);$('games').append(card)}}$('search').oninput=render;$('favorites').onclick=()=>{only=!only;$('favorites').setAttribute('aria-pressed',String(only));render()};document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;document.querySelectorAll('[data-cat]').forEach(x=>x.classList.toggle('active',x===b));render()});render();
// External listings are curated, never automatically scraped. Only HTTPS destinations allowed.
function safeURL(v){try{let u=new URL(v);return u.protocol==='https:'?u.href:null}catch{return null}}
fetch('/partners.json').then(r=>{if(!r.ok)throw Error('Partner catalog unavailable');return r.json()}).then(data=>{for(const g of Array.isArray(data.games)?data.games:[]){let url=safeURL(g.url);if(!url||!g.id||!g.title||games.some(x=>x.id===g.id))continue;games.push({id:g.id,title:String(g.title),desc:String(g.description||''),category:['Arcade','Estrategia','Lógica','Supervivencia'].includes(g.category)?g.category:'Arcade',tag:'JUEGO EXTERNO',accent:'#a7d6ff',glow:'#35435e',url,external:true,art:'<text x="125" y="105" text-anchor="middle" font-size="75" fill="#a7d6ff">▶</text>'})}render();let section=document.querySelector('#partners');if(!section)return;for(const l of Array.isArray(data.links)?data.links:[]){let url=safeURL(l.url);if(!url||!l.title)continue;let a=document.createElement('a');a.href=url;a.target='_blank';a.rel=l.sponsored?'sponsored noopener noreferrer':'noopener noreferrer';a.textContent=String(l.title)+(l.sponsored?' · Enlace comercial':' · Sitio externo');section.append(a);section.hidden=false}}).catch(()=>{});
const categoryNames = { estrategia: 'Estrategia', supervivencia: 'Supervivencia', logica: 'Lógica', arcade: 'Arcade' };
fetch('/api/games').then(async response => {
  if (!response.ok) return;
  const catalog = await response.json();
  if (!Array.isArray(catalog)) return;
  const original = new Map(games.filter(game => !game.external).map(game => [game.id, game]));
  const published = catalog.filter(game => /^\/juegos\/[a-z0-9-]+\/$/.test(game.url)).map(game => {
    const art = original.get(game.slug) ?? {
      art: '<text x="125" y="105" text-anchor="middle" font-size="75" fill="#cde0ff">◆</text>',
      accent: '#cde0ff', glow: '#35435e', tag: 'ARCADE NEXUS',
    };
    return { ...art, id: game.slug, title: game.title, desc: game.description, url: game.url,
      category: categoryNames[game.category] ?? 'Arcade' };
  });
  games.splice(0, games.length, ...published, ...games.filter(game => game.external));
  render();
}).catch(() => {});

import('/nexus-auth.mjs').then(async ({ api, session }) => {
  if (!await session()) return;
  const synced = await api('/me/favorites');
  const externallySaved = favs.filter(id => id.startsWith('external-'));
  favs = [...new Set([...externallySaved, ...synced.map(game => game.slug)])];
  accountApi = api;
  render();
}).catch(() => {});
