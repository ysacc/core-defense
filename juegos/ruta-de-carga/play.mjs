import {maps,move} from './maps.mjs';
const get=id=>document.getElementById(id);
const board=get('board'),level=get('level'),next=get('next');
const labels={'#':'Muro',C:'Recarga',E:'Salida',S:'Inicio','.':'Camino'};
const symbols={'#':'▰',C:'◇',E:'◎'};
let state,cells;
function paint() {
  for(const [index,button] of cells.entries()){
    const player=index===state.cell;
    button.toggleAttribute('data-player',player);
    button.textContent=player?'▲':symbols[button.dataset.tile]||'';
    button.setAttribute('aria-label',(player?'Dron · ':'')+labels[button.dataset.tile]+' · fila '+(Math.floor(index/7)+1)+', columna '+(index%7+1));
  }
  get('status').textContent=state.result==='win'?('Salida alcanzada en '+state.steps+' pasos.')
    :state.result==='empty'?'Batería agotada. Reinicia el mapa.':'Batería '+state.energy+' · '+state.steps+' pasos';
  next.hidden=state.result!=='win'||level.selectedIndex===maps.length-1;
}
function go(index){
  const moved=move(maps[level.selectedIndex],state,index);
  if(moved===state)return;
  state=moved;
  paint();
  if(state.result==='win')document.dispatchEvent(new Event('nexus-game-finished'));
}
function reset(){
  const map=maps[level.selectedIndex];
  state={cell:0,energy:map.energy,steps:0,result:null};
  cells=map.rows.join('').split('').map((tile,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.tile=tile;
    button.toggleAttribute('data-wall',tile==='#');
    button.toggleAttribute('data-station',tile==='C');
    button.toggleAttribute('data-exit',tile==='E');
    button.disabled=tile==='#';
    button.onclick=()=>go(index);
    return button;
  });
  board.replaceChildren(...cells);
  paint();
}
board.onkeydown=event=>{
  const offset={ArrowUp:-7,ArrowDown:7,ArrowLeft:-1,ArrowRight:1}[event.key];
  if(!offset)return;
  event.preventDefault();
  go(state.cell+offset);
};
get('reset').onclick=reset;
level.onchange=reset;
next.onclick=()=>{level.selectedIndex++;reset();board.focus();};
reset();
