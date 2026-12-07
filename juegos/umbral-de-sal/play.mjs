import {act,directions,enemyName,maxFloor,neighbors,newRun,nextFloor,size,upgrades} from './engine.mjs';
const get = id=>document.getElementById(id);
const board=get('board'),difficulty=get('difficulty');
const key='nexus:umbral-de-sal:run';
const recordKey='nexus:umbral-de-sal:record';
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let state=newRun('normal',seed()),best=0;
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.version===1&&Array.isArray(saved.swarm)&&Array.isArray(saved.walls)&&Array.isArray(saved.shards)&&
      ['play','upgrade','won','lost'].includes(saved.phase)&&['normal','hard'].includes(saved.difficulty))state=saved;
  best=Math.max(0,Math.min(maxFloor,Number(localStorage.getItem(recordKey))||0));
}catch{}
difficulty.value=state.difficulty;
const notes={empty:'Camino',wall:'Columna',player:'Tú',shard:'Fragmento',exit:'Esclusa'};
const signs={player:'▲',shard:'◆',exit:'▣',stalker:'✴',warden:'⛨',core:'✚'};
const cells=Array.from({length:size*size},(_,index)=>{
  const button=document.createElement('button');
  button.type='button';
  button.tabIndex=-1;
  button.onclick=()=>{play({type:'move',cell:index});board.focus();};
  return button;
});
board.append(...cells);
for(const [id,upgrade] of Object.entries(upgrades)){
  const button=document.createElement('button');
  button.type='button';
  const detail=document.createElement('small');
  detail.textContent=upgrade.description;
  button.append(upgrade.name,detail);
  button.onclick=()=>{state=nextFloor(state,id);save();board.focus();};
  get('upgrades').append(button);
}
function render(){
  get('floor').textContent=state.floor+'/'+maxFloor;
  get('health').textContent=state.hp+'/'+state.maxHp;
  get('charge').textContent=state.charge+'/'+state.maxCharge;
  get('shards').textContent=state.collected+'/3';
  get('status').textContent=state.message;
  get('record').textContent='Mayor sector completado en este dispositivo · '+best+'/'+maxFloor;
  get('pulse').disabled=state.phase!=='play'||state.charge<2;
  get('guard').disabled=state.phase!=='play';
  get('upgrades').hidden=state.phase!=='upgrade';
  const allowed=neighbors(state.cell);
  cells.forEach((button,index)=>{
    const enemy=state.swarm.find(item=>item.cell===index);
    const kind=index===state.cell?'player':enemy?.kind??(state.walls.includes(index)?'wall':
      state.shards.includes(index)?'shard':index===state.exit?'exit':'empty');
    button.dataset.kind=kind;
    button.toggleAttribute('data-enemy',Boolean(enemy));
    button.toggleAttribute('data-charging',Boolean(enemy?.charging));
    button.disabled=state.phase!=='play'||!allowed.includes(index)||kind==='wall';
    button.textContent=signs[kind]??'';
    button.setAttribute('aria-label',(enemy?enemyName(kind)+' · '+enemy.hp+' de salud'+(enemy.charging?' · onda inminente':''):notes[kind])+
      ' · fila '+(Math.floor(index/size)+1)+', columna '+(index%size+1));
  });
}
function save(){
  if(state.phase==='upgrade'||state.phase==='won')best=Math.max(best,state.floor);
  try{
    localStorage.setItem(key,JSON.stringify(state));
    localStorage.setItem(recordKey,String(best));
  }catch{}
  render();
}
function play(action){
  const next=act(state,action);
  if(next===state)return;
  state=next;
  save();
  if(['won','lost'].includes(state.phase))document.dispatchEvent(new Event('nexus-game-finished'));
}
get('new').onclick=()=>{state=newRun(difficulty.value,seed());save();board.focus();};
get('pulse').onclick=()=>{play({type:'pulse'});board.focus();};
get('guard').onclick=()=>{play({type:'guard'});board.focus();};
board.onkeydown=event=>{
  const index=['ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].indexOf(event.key);
  if(index>=0){event.preventDefault();play({type:'move',cell:state.cell+directions[index]});}
  if(event.key.toLowerCase()==='q')play({type:'pulse'});
  if(event.key.toLowerCase()==='e')play({type:'guard'});
};
save();
