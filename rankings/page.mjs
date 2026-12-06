import offlineCatalog from '/catalog-data.mjs';
import { createRanking } from '/ranking.mjs';

const filter=document.querySelector('#ranking-game');
const join=document.querySelector('#ranking-play');
const results=document.querySelector('#ranking-results');
const load=createRanking(results);
const requested=new URL(location.href).searchParams.get('juego');
let games=new Map();

function select() {
  const game=games.get(filter.value);
  join.hidden=!game;
  if(!game){void load(null);return;}
  join.href=game.url;
  join.textContent='Jugar '+game.title;
  void load(game.slug);
}
function show(entries) {
  const previous=filter.value;
  games=new Map(entries.map(game=>[game.slug,game]));
  filter.replaceChildren(...Array.from(games.values(),game=>new Option(game.title,game.slug)));
  filter.disabled=!games.size;
  const selected=previous||requested;
  if(games.has(selected))filter.value=selected;
  if(!games.size||previous!==filter.value)select();
}
filter.addEventListener('change',select);
show(offlineCatalog.map(game=>({...game,slug:game.id})));
try{
  const response=await fetch('/api/games',{signal:AbortSignal.timeout(5000)});
  if(response.ok){
    const entries=await response.json();
    if(Array.isArray(entries))show(entries.filter(item=>/^\/juegos\/[a-z0-9-]+\/$/.test(item.url)));
  }
}catch{}
