export const size = 9;
export const maxFloor = 5;
export const directions = [-size,-1,1,size];
export const upgrades = {
  blade: {name:'Filo resonante', description:'Aumenta el daño cuerpo a cuerpo en 1.'},
  plating: {name:'Coraza de nácar', description:'Aumenta la integridad máxima en 3 y recupera 4.'},
  coil: {name:'Bobina doble', description:'Aumenta la carga máxima en 2 y la rellena.'},
};
const enemies = {
  stalker:{name:'Acechador',health:2,damage:1},
  warden:{name:'Centinela',health:3,damage:2},
  core:{name:'Mandíbula',health:8,damage:2},
};
export const enemyName = kind => enemies[kind].name;
export function neighbors(cell) {
  return directions.map(offset=>cell+offset).filter(next=>next>=0 && next<size*size &&
    Math.abs(next%size-cell%size)+Math.abs(Math.floor(next/size)-Math.floor(cell/size))===1);
}
function distance(a,b) {
  return Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size));
}
function random(state) {
  state.seed = (Math.imul(state.seed,1664525)+1013904223)>>>0;
  return state.seed/4294967296;
}
function floorLayout(state) {
  const walls = [];
  // The central corridors connect every quadrant regardless of which pillars appear.
  for(let row=1;row<size-1;row++) for(let col=1;col<size-1;col++){
    if(row!==4&&col!==4&&row%2===0&&col%2===0&&random(state)<.85)walls.push(row*size+col);
  }
  const available = Array.from({length:size*size},(_,i)=>i)
    .filter(cell=>!walls.includes(cell)&&distance(cell,40)>=3&&cell!==8);
  const take = () => available.splice(Math.floor(random(state)*available.length),1)[0];
  const count = state.floor===maxFloor ? 5 : state.floor+1;
  const swarm = Array.from({length:count},(_,i)=>{
    const kind = state.floor===maxFloor&&i===0?'core':i%3===2?'warden':'stalker';
    return {kind,cell:take(),hp:enemies[kind].health+(state.difficulty==='hard'?1:0)};
  });
  return {...state,walls,swarm,shards:[take(),take(),take()],cell:40,exit:8,collected:0,
    phase:'play',guard:false,message:'Reúne tres fragmentos y alcanza la esclusa.'};
}
export function newRun(difficulty='normal',seed=1) {
  const hp=difficulty==='hard'?10:14;
  return floorLayout({version:1,seed:seed>>>0,difficulty,floor:1,hp,maxHp:hp,charge:4,maxCharge:4,damage:1,turn:0,kills:0});
}
function chase(enemy,goal,walls,occupied) {
  const seen=new Set([enemy.cell]);
  const queue=neighbors(enemy.cell).map(cell=>({cell,first:cell}));
  for(const {cell,first} of queue){
    if(seen.has(cell)||walls.includes(cell)||occupied.has(cell))continue;
    if(cell===goal)return first;
    seen.add(cell);
    for(const next of neighbors(cell))if(!seen.has(next))queue.push({cell:next,first});
  }
  return enemy.cell;
}
function enemyTurn(state) {
  const danger = [];
  const occupied = new Set(state.swarm.map(enemy=>enemy.cell));
  for(const enemy of state.swarm){
    const range=distance(enemy.cell,state.cell);
    if(enemy.kind==='core'&&enemy.charging){
      enemy.charging=false;
      if(range<=2){
        const damage=state.guard?1:3;
        state.hp-=damage;
        danger.push(damage);
      }
      state.message+=' Mandíbula descarga una onda de presión.';
      continue;
    }
    if(enemy.kind==='core'&&range<=2&&state.turn%3===0){
      enemy.charging=true;
      state.message+=' Mandíbula se prepara. Aléjate a más de dos casillas o cúbrete.';
      continue;
    }
    if(range===1){
      const damage=Math.max(0,enemies[enemy.kind].damage-(state.guard?2:0));
      state.hp-=damage;
      if(damage)danger.push(damage);
      continue;
    }
    if(enemy.kind==='warden'&&state.turn%2===1)continue;
    occupied.delete(enemy.cell);
    enemy.cell=chase(enemy,state.cell,state.walls,occupied);
    occupied.add(enemy.cell);
  }
  if(danger.length)state.message+=' Recibes '+danger.reduce((a,b)=>a+b,0)+' de daño.';
  if(state.hp<=0){state.hp=0;state.phase='lost';state.message='Tu equipo ha caído en el sector '+state.floor+'.';}
}
export function act(previous,action) {
  if(previous.phase!=='play')return previous;
  if(action.type==='move'&&(!neighbors(previous.cell).includes(action.cell)||previous.walls.includes(action.cell)))return previous;
  if(action.type==='pulse'&&previous.charge<2)return previous;
  if(!['move','pulse','guard'].includes(action.type))return previous;
  const state=structuredClone(previous);
  state.guard=false;
  state.turn++;
  if(action.type==='guard'){
    state.guard=true;
    state.charge=Math.min(state.maxCharge,state.charge+1);
    state.message='Cubres tu posición y recuperas una carga.';
  }else if(action.type==='pulse'){
    state.charge-=2;
    for(const enemy of state.swarm)if(distance(enemy.cell,state.cell)<=2)enemy.hp-=2;
    state.message='El pulso alcanza a los enemigos a dos casillas.';
  }else{
    const enemy=state.swarm.find(enemy=>enemy.cell===action.cell);
    if(enemy){
      enemy.hp-=state.damage;
      state.message='Golpeas a '+enemies[enemy.kind].name+'.';
    }else{
      state.cell=action.cell;
      state.message='Avanzas por el sector.';
      if(state.shards.includes(state.cell)){
        state.shards=state.shards.filter(cell=>cell!==state.cell);
        state.collected++;
        state.hp=Math.min(state.maxHp,state.hp+1);
        state.charge=Math.min(state.maxCharge,state.charge+1);
        state.message='Fragmento recuperado. +1 de integridad y carga.';
      }
    }
  }
  const survivors=state.swarm.filter(enemy=>enemy.hp>0);
  state.kills+=state.swarm.length-survivors.length;
  state.swarm=survivors;
  if(state.cell===state.exit){
    if(state.collected===3 && (state.floor!==maxFloor||!state.swarm.some(enemy=>enemy.kind==='core'))){
      state.phase=state.floor===maxFloor?'won':'upgrade';
      state.message=state.phase==='won'?'Escapaste con el núcleo de sal.':'Sector superado. Elige una mejora.';
      return state;
    }
    state.message=state.collected===3?'Derrota a Mandíbula para abrir la esclusa.':'La esclusa requiere tres fragmentos.';
  }
  enemyTurn(state);
  return state;
}
export function nextFloor(state,upgrade) {
  if(state.phase!=='upgrade'||!Object.hasOwn(upgrades,upgrade))return state;
  const next={...state,floor:state.floor+1};
  if(upgrade==='blade')next.damage++;
  if(upgrade==='plating'){next.maxHp+=3;next.hp=Math.min(next.maxHp,next.hp+4);}
  if(upgrade==='coil'){next.maxCharge+=2;next.charge=next.maxCharge;}
  next.hp=Math.min(next.maxHp,next.hp+3);
  next.charge=Math.min(next.maxCharge,next.charge+1);
  return floorLayout(next);
}
