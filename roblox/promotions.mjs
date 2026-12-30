import {robloxGames} from './catalog.mjs';
import {observePromotion,recordPromotion} from './metrics.mjs';
const root=document.querySelector('[data-roblox-promo]');
if(root){
  let games=robloxGames,index=0,paused=false,hover=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const link=root.querySelector('[data-promo-link]'), image=root.querySelector('[data-promo-image]'),title=root.querySelector('[data-promo-title]'),button=root.querySelector('[data-promo-pause]');
  function render(){
    root.hidden=!games.length;
    const game=games[index];if(!game)return;
    link.href='https://games.nexodistrito.lat'+game.url;image.src=game.cover;title.textContent=game.title;
    observePromotion(root,game.slug,'district-banner');
  }
  link.addEventListener('click',()=>{if(games[index])recordPromotion(games[index].slug,'district-banner','click');});
  button.onclick=()=>{paused=!paused;button.textContent=paused?'Reanudar':'Pausar';button.setAttribute('aria-pressed',String(paused));};
  root.addEventListener('mouseenter',()=>hover=true);root.addEventListener('mouseleave',()=>hover=false);
  setInterval(()=>{if(paused || hover || root.contains(document.activeElement) || document.hidden || reduced.matches || games.length<2)return;index=(index+1)%games.length;render();},8000);
  fetch('/api/roblox/config').then(response=>{if(!response.ok)throw Error();return response.json();}).then(states=>{
    games=states.filter(state=>state.published && state.promoted).map(state=>robloxGames.find(game=>game.slug===state.slug)).filter(Boolean);index=0;render();
  }).catch(()=>render());
  render();
}

