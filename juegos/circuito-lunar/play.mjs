import { puzzle,toggle } from './engine.mjs';

const boardEl=document.querySelector('#board');
const status=document.querySelector('#play-status');
const counters=document.querySelector('#counters');
const selector=document.querySelector('#mode');
const reset=document.querySelector('#reset');
const newButton=document.querySelector('#new-puzzle');
const undo=document.querySelector('#undo');
const bestEl=document.querySelector('#daily-best');
const storageKey='nexus-circuito-lunar-daily-v1';
let size,key,daily,board,moves=[],best;

function storedDaily() {
  try { return JSON.parse(localStorage.getItem(storageKey)); } catch { return null; }
}

function save() {
  if(!daily)return;
  try { localStorage.setItem(storageKey,JSON.stringify({key,moves,best})); } catch {}
}

function refresh() {
  const lit=board.filter(Boolean).length;
  const won=lit===0;
  counters.textContent=moves.length+(moves.length===1?' pulsación':' pulsaciones')+' · '+lit+(lit===1?' luz encendida':' luces encendidas');
  undo.disabled=!moves.length||won;
  bestEl.hidden=!daily;
  bestEl.textContent=best?'Mejor reto de hoy: '+best+' pulsaciones':'Aún no has resuelto el reto de hoy.';
  for(const [index,cell] of [...boardEl.children].entries()){
    const row=Math.floor(index/size)+1,col=index%size+1;
    cell.setAttribute('aria-label','Fila '+row+', columna '+col);
    cell.setAttribute('aria-pressed',String(board[index]));
    cell.textContent=board[index]?'●':'○';
    cell.disabled=won;
  }
}

function play(index) {
  if(!board.some(Boolean))return;
  moves.push(index);
  board=toggle(board,size,index);
  const won=!board.some(Boolean);
  if(won){
    if(daily)best=Math.min(best??Infinity,moves.length);
    status.textContent='¡Circuito apagado! Lo lograste en '+moves.length+' pulsaciones.';
    document.dispatchEvent(new Event('nexus-game-finished'));
  }else{
    status.textContent='';
  }
  save();
  refresh();
  if(won)reset.focus();
}

function start({newPuzzle=false, restore=false}={}) {
  daily=selector.value==='daily';
  size=daily?5:Number(selector.value);
  if(daily)key=new Date().toISOString().slice(0,10);
  else if(newPuzzle||typeof key!=='number')key=crypto.getRandomValues(new Uint32Array(1))[0];
  board=puzzle(size,key).board;
  moves=[];
  const previous=daily?storedDaily():null;
  best=previous?.key===key&&Number.isSafeInteger(previous.best)&&previous.best>0?previous.best:null;
  if(restore && previous?.key===key && Array.isArray(previous.moves) && previous.moves.length<=2000 &&
      previous.moves.every(index=>Number.isInteger(index)&&index>=0&&index<size*size)){
    moves=previous.moves.slice();
    for(const index of moves)board=toggle(board,size,index);
  }
  status.textContent=board.some(Boolean)?'':'¡Ya resolviste el reto de hoy!';
  boardEl.style.setProperty('--columns',size);
  boardEl.replaceChildren(...board.map((_,index)=>{
    const cell=document.createElement('button');
    cell.type='button';
    cell.onclick=()=>play(index);
    cell.onkeydown=event=>{
      const row=Math.floor(index/size),col=index%size;
      const neighbors={ArrowUp:row>0?index-size:index,ArrowDown:row<size-1?index+size:index,
        ArrowLeft:col>0?index-1:index,ArrowRight:col<size-1?index+1:index};
      if(Object.hasOwn(neighbors,event.key)){
        event.preventDefault();
        boardEl.children[neighbors[event.key]].focus();
      }
    };
    return cell;
  }));
  newButton.hidden=daily;
  save();
  refresh();
}

selector.onchange=()=>start({newPuzzle:true,restore:true});
reset.onclick=()=>start();
newButton.onclick=()=>start({newPuzzle:true});
undo.onclick=()=>{
  if(!moves.length||!board.some(Boolean))return;
  board=toggle(board,size,moves.pop());
  status.textContent='Última pulsación deshecha.';
  save();
  refresh();
};
start({restore:true});
