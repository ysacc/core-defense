import games from './catalog-data.mjs';
import {readBoard,validBoard,writeBoard} from './save-2048.mjs';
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
  const board = document.createElement('details');
  const rank = document.createElement('summary');
  rank.textContent='Clasificación verificada';
  const ranking = document.createElement('p');
  board.append(rank,ranking);
  board.addEventListener('toggle',async()=>{
    if(!board.open)return;
    ranking.textContent='Cargando…';
    try {
      const res=await fetch('/api/games/'+slug+'/scores',{signal:AbortSignal.timeout(5000)});
      if(!res.ok) throw new Error();
      const scores=await res.json();
      const list=document.createElement('ol');
      for(const score of scores){
        const row=document.createElement('li');
        row.textContent=(score.display_name || 'Jugador')+' · '+score.score;
        list.append(row);
      }
      if(scores.length) ranking.replaceChildren(list);
      else ranking.textContent='Todavía no hay puntuaciones verificadas.';
    } catch { ranking.textContent='Clasificación no disponible.'; }
  });
  panel.append(actions,status,help,board);
  const heading=page.querySelector('h1');
  if(heading) heading.after(panel);
  else page.prepend(panel);
  import('./game-motion.mjs').then(({installGameMotion})=>installGameMotion(page,slug)).catch(()=>{});
  let api, active, pending, closing, canTrack = false, sound=false, version=0, synchronize;
  const key=records.get(slug);
  const idleKey='nexus-idle-progress-v1';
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
    if (!api || active || pending || !canTrack) return;
    const id=crypto.randomUUID();
    pending=api('/games/'+slug+'/sessions',{method:'POST',body:{id}})
      .then(()=>{active=id; finish.hidden=false;})
      .catch(()=>{status.textContent='No se pudo registrar el inicio de la sesión.';})
      .finally(()=>{pending=undefined;});
    await pending;
  }
  async function finishSession() {
    if(pending)await pending;
    if(!active||closing)return;
    closing=api('/me/sessions/'+active,{method:'PUT'});
    try{
      await closing;
      active=undefined;finish.hidden=true;
      status.textContent='Sesión registrada.';
      if(sound)playSound();
      synchronize?.().catch(()=>{});
    }finally{closing=undefined;}
  }
  const finish=button('Finalizar sesión',finishSession);
  const onFinished=()=>finishSession().catch(()=>{status.textContent='No se pudo cerrar la sesión. Puedes reintentar.';});
  document.addEventListener('nexus-game-finished',onFinished);
  finish.hidden=true;
  page.addEventListener('pointerdown',event=>{
    if(event.target.closest('canvas,#play,#restart,#new,.board,#grid,#controls,.gameframe'))start();
  });
  document.addEventListener('keydown',event=>{
    if(!event.repeat && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key) &&
      !event.target.closest('button,input,a,summary'))start();
  });
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin || event.source!==frame?.contentWindow)return;
    if(event.data==='nexus-game-input')start();
    if(event.data==='nexus-game-finished')onFinished();
  });

  function saveState() {
    const state={};
    if(slug==='2048'){const board=readBoard();if(board)state.board2048=board;}
    if(key) {
      const record=Number(localStorage.getItem(key));
      if(Number.isSafeInteger(record) && record>0) state.record=record;
    }
    if(slug==='idle-business'){
      const raw=localStorage.getItem(idleKey);
      if(raw && raw.length<5000) state.idle=JSON.parse(raw);
    }
    return state;
  }
  import('/nexus-auth.mjs').then(async client=>{
    if(!await client.session())return;
    api=client.api;canTrack=Boolean(crypto.randomUUID);
    if(canTrack)button('Registrar sesión',start);
    if(slug==='sudoku'){
      const purchases=await api('/me/purchases').catch(()=>[]);
      if(purchases.some(item=>item.item_slug==='sudoku-hint')){
        const hint=button('Usar pista casual',()=>document.dispatchEvent(new Event('nexus-sudoku-hint')));
        hint.title='Una pista por tablero. Marcará la partida como asistida.';
      }
    }
    if(!key)return;
    let remote;
    try { remote=await api('/me/progress/'+slug); version=remote.version; }
    catch(error){ if(error?.status!==404) throw error; }
    const restore=button('Recuperar progreso',()=>{
        const state=remote.state;
        if(slug==='2048'&&validBoard(state.board2048)&&!writeBoard(state.board2048)){
          throw new Error('No se pudo recuperar el tablero en este dispositivo.');
        }
        if(Number.isSafeInteger(state.record) && state.record>0) {
          const current=Number(localStorage.getItem(key));
          localStorage.setItem(key,String(current>0 ? (slug==='sudoku'?Math.min(current,state.record):Math.max(current,state.record)) : state.record));
        }
        const idle=state.idle;
        if(slug==='idle-business' && idle && Array.isArray(idle.owned) && idle.owned.length===5 &&
          idle.owned.every(n=>Number.isSafeInteger(n) && n>=0) &&
          [idle.cash,idle.last,idle.earned].every(n=>Number.isFinite(n) && n>=0)){
          const local=saveState().idle;
          if(!local || Number(local.last)<idle.last)localStorage.setItem(idleKey,JSON.stringify(idle));
        }
        location.reload();
      });
    restore.hidden=!remote;
    restore.title='Combina récords y recupera el guardado más reciente disponible.';
    let saving,lastSaved;
    const originalRemoteBoard=remote?.state?.board2048;
    let needsBoardChoice=slug==='2048' && validBoard(originalRemoteBoard) &&
      JSON.stringify(originalRemoteBoard)!==JSON.stringify(readBoard());
    if(needsBoardChoice)status.textContent='Hay otro tablero en tu cuenta. Puedes recuperarlo o guardar el tablero de este dispositivo.';
    synchronize=async (visible=false)=>{
      const state=saveState();
      if(needsBoardChoice){
        if(!visible || !window.confirm('¿Reemplazar el tablero de tu cuenta por el de este dispositivo?'))return;
      }
      if(!Object.keys(state).length){if(visible)status.textContent='Todavía no hay un progreso guardable.';return;}
      const fingerprint=JSON.stringify(state);
      if(saving)return;
      if(fingerprint!==lastSaved){
        saving=api('/me/progress/'+slug,{method:'PUT',body:{state,version}});
        try{remote=await saving;version=remote.version;lastSaved=fingerprint;needsBoardChoice=false;restore.hidden=false;}
        finally{saving=undefined;}
      }
      if(visible){status.textContent='Progreso sincronizado.';if(sound)playSound();}
    };
    button('Guardar progreso',()=>synchronize(true));
    const autosave=setInterval(()=>{if(!document.hidden&&active)synchronize().catch(()=>{});},45000);
    window.addEventListener('pagehide',event=>{if(!event.persisted)clearInterval(autosave);});
    if(slug!=='sudoku' && slug!=='idle-business')button('Enviar récord',async()=>{
      const score=saveState().record;
      if(!score){status.textContent='Todavía no has conseguido un récord.';return;}
      await api('/games/'+slug+'/scores',{method:'POST',body:{score}});
      status.textContent='Récord enviado a revisión.';
    });
  }).catch(()=>{status.textContent='La sincronización de la cuenta no está disponible.';});
}
