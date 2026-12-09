import games from './catalog-data.mjs';
import { createRanking } from './ranking.mjs';
import { gameProgress } from './game-progress.mjs';
import { playSound, records, tutorials } from './game-arcade.mjs';

const slug = location.pathname.split('/')[2];
const game = games.find(entry => entry.id === slug);
const page = document.querySelector('main');
const frame = page?.querySelector('iframe');
if (game && page) install();

function install() {
  const historyKey = 'nexus-history';
  try {
    const history = JSON.parse(localStorage.getItem(historyKey) || '[]');
    localStorage.setItem(historyKey,JSON.stringify([slug,...(Array.isArray(history) ? history : []).filter(value=>value!==slug)].slice(0,30)));
  } catch {}
  page.classList.add('nexus-play-page');
  document.body.style.setProperty('--game-accent',game.accent);
  document.body.style.setProperty('--game-glow',game.glow);
  const panel = document.createElement('section');
  panel.className='nexus-game-tools';
  panel.setAttribute('aria-label','Herramientas de juego');
  const actions = document.createElement('div');
  actions.className='nexus-game-actions';
  const status = document.createElement('p');
  status.setAttribute('role','status');
  const help = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent='Guía rápida';
  const copy=document.createElement('p');
  copy.textContent=tutorials[slug];
  help.append(summary,copy);
  const ranking = document.createElement('section');
  ranking.className='game-ranking';
  ranking.setAttribute('aria-labelledby','game-ranking-title');
  const rank = document.createElement('h2');
  rank.id='game-ranking-title';
  rank.textContent='Ranking del juego';
  const results = document.createElement('div');
  results.setAttribute('aria-live','polite');
  const rankingLink = document.createElement('a');
  rankingLink.href='/rankings/?juego='+encodeURIComponent(slug);
  rankingLink.textContent='Ver ranking completo';
  ranking.append(rank,results,rankingLink);
  const guide = page.querySelector('.game-tips');
  if(guide)guide.prepend(ranking);
  panel.append(actions,status,help);
  if(!guide)panel.append(ranking);
  void createRanking(results,10)(slug);
  const heading=page.querySelector('h1');
  const siegeStage = page.querySelector('.siege-stage');
  if(siegeStage) siegeStage.after(panel);
  else if(heading) heading.after(panel);
  else page.prepend(panel);
  import('./game-motion.mjs').then(({installGameMotion})=>installGameMotion(page,slug)).catch(()=>{});
  let api, active, pending, closing, playerId, sound=false, interacted=false;
  const key=records.get(slug);
  const personal=document.createElement('p');
  personal.className='nexus-personal-record';
  if(key)actions.after(personal);
  const progress=gameProgress({slug,key,showRecord:value=>{
    if(!key)return;
    const unit=({sudoku:' s','click-sprint':' clics',memoria:' intentos'})[slug]??'';
    const label='Récord personal: '+(value?value.toLocaleString('es')+unit:'—');
    if(personal.textContent!==label)personal.textContent=label;
  }});
  const sessionKey=()=> 'nexus-open-session-'+playerId+'-'+slug;
  const button = (label, handler) => {
    const control=document.createElement('button');
    control.type='button'; control.textContent=label;
    control.onclick=async()=>{
      control.disabled=true;
      try { await handler(control); }
      catch(error){status.textContent=error?.message || 'No se pudo completar la acción.';}
      finally{control.disabled=false;}
    };
    actions.append(control);
    return control;
  };
  const fullTarget=frame || page;
  if (document.fullscreenEnabled && fullTarget.requestFullscreen) button('Pantalla completa',async()=>{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await fullTarget.requestFullscreen();
  });
  if (window.AudioContext || window.webkitAudioContext) button('Sonido: apagado',control=>{
    sound=!sound; control.textContent=sound?'Sonido: encendido':'Sonido: apagado';
    control.setAttribute('aria-pressed',String(sound));
    if(sound)playSound();
  }).setAttribute('aria-pressed','false');

  async function start(){
    interacted=true;
    if(!api||active||pending||!crypto.randomUUID)return;
    const id=crypto.randomUUID();
    pending=api('/games/'+slug+'/sessions',{method:'POST',body:{id}})
      .then(()=>{
        active=id;
        try{localStorage.setItem(sessionKey(),id)}catch{}
      }).catch(()=>{}).finally(()=>{pending=undefined;});
    await pending;
  }
  async function finishSession(){
    if(pending)await pending;
    if(!active||closing)return;
    const id=active;
    closing=api('/me/sessions/'+id,{method:'PUT',keepalive:true});
    try{
      await closing;
      active=undefined;
      try{if(localStorage.getItem(sessionKey())===id)localStorage.removeItem(sessionKey())}catch{}
    }catch(error){
      if(error?.status===404){
        active=undefined;
        try{localStorage.removeItem(sessionKey())}catch{}
      }
    }finally{closing=undefined;}
  }
  function onFinished(){
    void finishSession();
    void progress.sync(true);
    if(sound)playSound();
  }
  document.addEventListener('nexus-game-finished',onFinished);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)void finishSession();
  });
  window.addEventListener('pagehide',()=>void finishSession());
  page.addEventListener('pointerdown',event=>{
    if(event.target.closest('canvas,#play,#area,#restart,#new,.board,#grid,#controls,.gameframe,#match-board'))void start();
  });
  document.addEventListener('keydown',event=>{
    if(!event.repeat && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key) &&
      !event.target.closest('button,input,a,summary'))void start();
  });
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin || event.source!==frame?.contentWindow)return;
    if(event.data==='nexus-game-input')void start();
    if(event.data==='nexus-game-finished')onFinished();
  });

  import('/nexus-auth.mjs').then(async client=>{
    const user=await client.session();
    if(!user)return;
    api=client.api;
    playerId=user.id;
    progress.connect(api,user);
    try{active=localStorage.getItem(sessionKey())??undefined}catch{}
    if(active)await finishSession();
    if(interacted)void start();
    if(slug==='sudoku'){
      const purchases=await api('/me/purchases').catch(()=>[]);
      if(purchases.some(item=>item.item_slug==='sudoku-hint')){
        const hint=button('Usar pista casual',()=>document.dispatchEvent(new Event('nexus-sudoku-hint')));
        hint.title='Una pista por tablero. Marcará la partida como asistida.';
      }
    }
  }).catch(()=>{});
}
