import { robloxGames } from './catalog.mjs';
fetch('/api/roblox/config').then(response=>{if(!response.ok)throw Error();return response.json();}).then(states=>{
  const unpublished=new Set(states.filter(row=>!row.published).map(row=>row.slug));
  for(const game of robloxGames){
    if(!unpublished.has(game.slug))continue;
    for(const card of document.querySelectorAll('.tile'))if(card.querySelector('a')?.getAttribute('href')===game.url)card.remove();
    if(document.querySelector('[data-roblox-game]')?.dataset.robloxGame===game.id){
      document.getElementById('roblox-age').disabled=true;
      document.getElementById('roblox-play').remove();
      document.getElementById('roblox-stats-status').textContent='Esta experiencia no está disponible actualmente.';
    }
  }
}).catch(()=>{});
const root=document.querySelector('[data-roblox-game]');
if(root){
  const game=robloxGames.find(game=>game.id===root.dataset.robloxGame);
  const consent=document.getElementById('roblox-age');
  const play=document.getElementById('roblox-play');
  if(game && consent && play){
    consent.addEventListener('change',()=>{play.hidden=!consent.checked;});
    play.addEventListener('click',event=>{
      if(!consent.checked){event.preventDefault();return;}
      try {const history=JSON.parse(localStorage.getItem('nexus-history')||'[]');localStorage.setItem('nexus-history',JSON.stringify([game.slug,...history.filter(slug=>slug!==game.slug)].slice(0,50)));}catch{}
    });
    fetch('/api/roblox/').then(response=>{if(!response.ok)throw Error();return response.json();}).then(data=>{
      const current=data.games?.find(row=>row.id===game.id);
      if(!current?.stats)return;
      const format=new Intl.NumberFormat('es');
      for(const el of root.querySelectorAll('[data-stat]'))el.textContent=current.stats[el.dataset.stat]===null?'No disponible':format.format(current.stats[el.dataset.stat]);
      document.getElementById('roblox-stats-status').textContent='Datos públicos de Roblox · '+new Date(data.updatedAt).toLocaleString('es');
    }).catch(()=>{});
  }
}
const genre=document.getElementById('roblox-genre');
if(genre)genre.addEventListener('change',()=>{
  for(const card of document.querySelectorAll('[data-roblox-category]'))card.hidden=Boolean(genre.value && card.dataset.robloxCategory!==genre.value);
});

