import { onlineChess } from '/chess-pro/online.mjs';
import * as T from '/vendor/three.module.js';
import {buildOutpost, defenseModel, infectedModel, paintGround, groundWidth, groundDepth} from './arena-art.mjs';
const $=x=>document.getElementById(x),canvas=$('board');
if (window !== window.parent) document.body.dataset.embedded = '';
$('show-rules').onclick = () => $('rules-dialog').showModal();
$('show-raids').onclick = () => $('raid-dialog').showModal();
const defs=[['Barricada',10,0,1,0,0x94633d,'block'],['Mina',15,95,1,.6,0xe4ad44,'mine'],['Púas',20,5,.5,.65,0x9caebc,'spike'],['Cañón',35,30,1.1,3.3,0xffb45b,'gun'],['Ametralladora',45,8,.23,2.8,0x52d8ff,'rapid'],['Lanzagranadas',55,24,1.35,3.2,0xc8ed65,'area'],['Lanzallamas',65,9,.3,1.65,0xff713e,'flame'],['Francotirador',70,72,2.1,5,0xd4e5ff,'sniper'],['Tesla',85,28,.85,3,0xb38aff,'chain'],['Lanzacohetes',95,65,2.1,4,0xff7488,'area'],['Bombardeo',120,180,1,2.5,0xffdc76,'bomb']];
const names=['Tú','Atlas · BOT','Nova · BOT'],colors=[0x4ba9ff,0xf2ba57,0xbe90ff],zlane=i=>(i-1)*3.65;
const gl=canvas.getContext('webgl2',{antialias:true});
const renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true}):createFlatRenderer(canvas);
if(gl){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
}
const scene=new T.Scene();scene.background=new T.Color(0x0b151b);const cam=new T.OrthographicCamera(-11,11,7,-7,.1,100);cam.position.set(0,26,15);cam.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xc9e4f3,0x655241,1.67));const sun=new T.DirectionalLight(0xffd19a,2.3);sun.position.set(-11,17,-9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:45});sun.shadow.bias=-.0005;scene.add(sun);
const materials=new Map();function mat(c){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.65,metalness:.12}));return materials.get(c)}
const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,14),ball=new T.SphereGeometry(1,12,8);function mesh(p,geo,c,x,y,z,a,b,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(a,b,d);m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
const box=(p,c,x,y,z,a,b,d)=>mesh(p,cube,c,x,y,z,a,b,d),cyl=(p,c,x,y,z,a,b)=>mesh(p,cylinder,c,x,y,z,a,b,a),orb=(p,c,x,y,z,a,b=a,d=a)=>mesh(p,ball,c,x,y,z,a,b,d);
const slots = [], pickables = [];
const pathTypes = ['block', 'mine', 'spike', 'bomb'];
const shapes = {mesh,box,cyl,orb};
const lanes = colors.map((_,lane)=>zlane(lane));
const ground = paintGround(zlane);
const terrain = new T.Group();
scene.add(terrain);
if (gl) buildOutpost(terrain,ground,lanes,colors,shapes);

const hitGeometry = new T.PlaneGeometry(.95,.92);
const hitMaterial = new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
const bracket = new T.BufferGeometry();
const bracketPoints = [];
for (const x of [-1,1]) for (const z of [-1,1]) {
  const tip = new T.Vector3(x*.33,0,z*.33);
  bracketPoints.push(tip,new T.Vector3(x*.13,0,z*.33),tip,new T.Vector3(x*.33,0,z*.13));
}
bracket.setFromPoints(bracketPoints);
const bracketMaterials = colors.map(color=>new T.LineBasicMaterial({color,transparent:true,opacity:.96}));

for (let lane = 0; lane < lanes.length; lane++) {
  for (let column = 0; column < 6; column++) {
    for (const side of [-1,0,1]) {
      const x = -6.5 + column*2.15;
      const z = lanes[lane] + side*1.18;
      const hint = new T.LineSegments(bracket,bracketMaterials[lane]);
      hint.position.set(x,.052,z);
      hint.visible = false;
      terrain.add(hint);
      const slot = {id:slots.length,lane,x,z,path:side===0,hint};
      slots.push(slot);
      const hit = new T.Mesh(hitGeometry,hitMaterial);
      hit.position.set(x,.06,z);
      hit.rotation.x = -Math.PI/2;
      hit.userData.slot = slot;
      terrain.add(hit);
      pickables.push(hit);
    }
  }
}
const ringGeometry = new T.RingGeometry(.32, .43, 32);
const ring = new T.Mesh(ringGeometry, new T.MeshBasicMaterial({color: 0xd8f478, side: T.DoubleSide}));
ring.rotation.x = -Math.PI / 2;
ring.visible = false;
scene.add(ring);
let playerSlots = slots.filter(slot => slot.lane === 0);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cursor = 1;
const mode = $('play-mode');
let remote, sending = false, enemyId = 0, dirty = false, lastHeartbeat = 0;
let acknowledged = new Set();
const isOnline = () => mode.value === 'online';
const isGuest = () => isOnline() && remote?.side === 'b';
const activeLane = () => isGuest() ? 1 : 0;
const hasMatch = () => !isOnline() || Boolean(remote?.ready && (!isGuest() || remote.board.length));
const opponents = () => isGuest() ? [0,2] : [1,2];
const baseName = id => isOnline()
  ? (id === activeLane() ? 'Tú' : id === 2 ? 'Nova · BOT' : 'Rival')
  : names[id];
const online = onlineChess(syncRoom, {
  game: 'zombie-siege', page: '/zombie-siege/', pollDelay: 850,
  describe: state => !state.ready ? 'Esperando al segundo jugador.'
    : state.side === 'w' ? 'Tu base es azul. Inicia la oleada cuando estés listo.'
    : state.updatedAt && Date.now()-state.updatedAt>6500 && state.board[0]?.phase!=='end'
      ? 'Esperando conexión con el anfitrión.'
      : 'Tu base es ámbar. El anfitrión inicia las oleadas.',
});
const siege = $('siege');
const fullscreen = $('fullscreen');
fullscreen.hidden = !document.fullscreenEnabled || !siege.requestFullscreen;
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      await siege.requestFullscreen();
      if (matchMedia('(pointer: coarse)').matches && screen.orientation?.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    }
  } catch {
    $('notice').textContent = 'El navegador no permitió abrir la pantalla completa.';
  }
};
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
});
const world=new T.Group();scene.add(world);const ray=new T.Raycaster(),mouse=new T.Vector2();let players,wave,phase,paused,selected,last=0,token=0,fx=[],clock=0,bonusTimer;
function towerModel(t) {
  const def = defs[t.type];
  return defenseModel({kind:def[6],color:def[5],world,slot:t.slot,shapes});
}
function zombie(p,k) {
  const {group:g,limbs} = infectedModel(k,world,shapes);
  const hp = [30,18,110,65][k]+wave*7;
  return {g,limbs,id:++enemyId,x:7.6,hp,max:hp,k,slow:0};
}
function walking(enemy, elapsed) {
  if (reducedMotion || paused) return;
  const stride = Math.sin(elapsed*9+enemy.id*.37);
  for (const {arm,leg,side} of enemy.limbs) {
    arm.rotation.z = stride*side*.18;
    leg.rotation.z = -stride*side*.42;
  }
  enemy.g.rotation.z = stride*.045;
}
function build(p,slot,type){let d=defs[type];if(!p.alive||p.coins<d[1]||p.towers.some(t=>t.slot===slot)||slot.lane!==p.id)return false;let path=['block','mine','spike','bomb'].includes(d[6]);if(slot.path!==path)return false;p.coins-=d[1];if(d[6]==='bomb'){for(let e of p.enemies)if(Math.abs(e.x-slot.x)<d[4])e.hp-=d[2];effect(slot.x,zlane(p.id),slot.x,zlane(p.id),d[5],d[6]);return true}let t={type,slot,hp:100,cd:0};t.g=towerModel(t);p.towers.push(t);return true}
const glowMaterials = new Map();
function effect(x, z, xx, zz, color, kind) {
  if (!gl) return;
  if (!glowMaterials.has(color)) {
    glowMaterials.set(color, new T.MeshBasicMaterial({color, side: T.DoubleSide}));
  }
  const pulse = !reducedMotion && ['bomb', 'area', 'mine'].includes(kind);
  const flash = new T.Mesh(pulse ? ringGeometry : cube, glowMaterials.get(color));
  flash.position.set(pulse ? xx : (x + xx) / 2, pulse ? .19 : .65, pulse ? zz : (z + zz) / 2);
  if (pulse) flash.rotation.x = -Math.PI / 2;
  else {
    flash.rotation.y = -Math.atan2(zz - z, xx - x);
    flash.scale.set(Math.max(.12, Math.hypot(xx - x, zz - z)), .04, .04);
  }
  world.add(flash);
  fx.push({m: flash, ttl: pulse ? .25 : .10, pulse});
}
function bot(p){let options=slots.filter(s=>s.lane===p.id&&!s.path&&!p.towers.some(t=>t.slot===s)).sort((a,b)=>a.x-b.x);for(let t of (p.id===1?[4,3,5,3,7]:[5,3,4,8,3])){if(options.length&&p.coins>=defs[t][1])build(p,options.shift(),t)}let blocks=slots.filter(s=>s.lane===p.id&&s.path&&!p.towers.some(t=>t.slot===s));if(blocks.length&&p.coins>=10)build(p,blocks[0],0)}
const playerCards = names.map((name, id) => {
  const card = document.createElement('div');
  card.className = 'player';
  card.style.setProperty('--team', '#' + colors[id].toString(16));
  card.innerHTML = '<b>' + name + '</b><div class="metrics"><strong></strong><span></span></div><progress class="health" max="100" aria-label="Salud de ' + name + '"></progress><small></small>';
  $('players').append(card);
  return card;
});
function ui() {
  $('wave').textContent = 'Oleada ' + wave;
  $('phase').textContent = paused ? 'En pausa' : {prep:'Preparación', fight:'Combate', bonus:'Desafío', end:'Fin de partida'}[phase];
  for (const p of players) {
    const card = playerCards[p.id];
    const hp = Math.max(0, Math.ceil(p.hp));
    const label = baseName(p.id);
    card.querySelector('b').textContent = label;
    card.querySelector('progress').setAttribute('aria-label','Salud de '+label);
    card.querySelector('strong').textContent = Math.floor(p.coins) + ' monedas';
    card.querySelector('.metrics span').textContent = hp + ' PS';
    card.querySelector('progress').value = hp;
    card.querySelector('small').textContent = p.alive ? p.score + ' puntos' : 'Base eliminada';
  }
  const self = players[activeLane()];
  const openPositions = hasMatch() && self.alive && !paused && ['prep','fight'].includes(phase);
  const isTrap = pathTypes.includes(defs[selected][6]);
  const affordable = self.coins >= defs[selected][1];
  $('arsenal-balance').textContent = Math.floor(self.coins);
  $('arsenal-balance').setAttribute('aria-label', Math.floor(self.coins) + ' monedas disponibles');
  for (const slot of slots) {
    slot.hint.visible = openPositions && affordable && slot.lane===self.id && slot.path===isTrap &&
      !self.towers.some(tower=>tower.slot===slot);
  }
  $('start').disabled = !hasMatch() || isGuest() || phase !== 'prep';
  $('pause').disabled = !hasMatch() || isGuest() || phase !== 'fight';
  $('reset').hidden = isOnline();
  $('pause').textContent = paused ? 'Reanudar' : 'Pausa';
  opponents().forEach((target,index)=>{
    const button = $('send'+(index+1));
    button.firstChild.textContent = 'Enviar a '+baseName(target).replace(' · BOT','')+' ';
    button.disabled = !hasMatch() || sending || paused || phase !== 'fight' || wave < 3 ||
      !players[target].alive || self.coins < 20 || !self.alive;
  });
  [...$('shop').children].forEach((button, index) => {
    button.disabled = !hasMatch() || paused || self.coins < defs[index][1] || !self.alive || !['prep', 'fight'].includes(phase);
    button.classList.toggle('selected', selected === index);
    button.setAttribute('aria-pressed', selected === index);
  });
}
const defenseArt = [
  '<path fill="#f0a572" d="M8 12h34v8H8zm0 17h34v8H8z"/><path fill="#a26040" d="M12 8h7v34h-7zm19 0h7v34h-7z"/><path d="m9 16 32 17"/>',
  '<path fill="#a78d48" d="M7 24q3-10 18-10t18 10v10q-18 10-36 0z"/><ellipse cx="25" cy="24" rx="18" ry="8" fill="#ffd36f"/><circle cx="25" cy="22" r="5" fill="#ff664d"/><path d="M13 29v6m24-6v6"/>',
  '<path fill="#536f7b" d="M6 33h38v8H6z"/><path fill="#c9e6ec" d="m9 33 6-19 6 19m-1 0 5-25 5 25m0 0 6-19 6 19"/>',
  '<path fill="#c47745" d="M8 32h34v8H8z"/><path fill="#ffc171" d="M14 31V21l6-7h13l7 7v10z"/><path fill="#eb9b53" d="m22 21 20-10 4 7-20 10z"/><circle cx="24" cy="25" r="4" fill="#5e3b32"/>',
  '<path fill="#40758d" d="M8 34h30v7H8zm7-13h17v13H15z"/><path fill="#91e5f5" d="M24 14h20v5H24zm0 8h20v5H24z"/><path d="M33 14v13"/>',
  '<path fill="#718741" d="M10 33h31v8H10zm7-12h15v12H17z"/><path fill="#cfe88b" d="m16 24 19-13 6 7-19 13z"/><circle cx="39" cy="11" r="5" fill="#f3cf6c"/>',
  '<path fill="#9b4b37" d="M7 33h30v7H7zm8-15h13v15H15z"/><path fill="#e4ad76" d="M23 20h14v6H23z"/><path fill="#ff8455" d="M35 24c0-7 7-7 8-14 7 8 5 18-2 20-4 1-7-2-6-6z"/><path fill="#ffe280" d="M39 26c0-4 4-3 4-7 4 6 0 10-4 7z"/>',
  '<path fill="#718292" d="M9 33h30v8H9z"/><path fill="#e2edf6" d="M13 19h33v5H13zm7 5h13v7H20z"/><path d="m20 30-6 6m16-6 6 6"/><path fill="#84ccf6" d="M21 12h13v6H21z"/>',
  '<path fill="#7857a8" d="M10 34h30v7H10zm13-19h5v19h-5z"/><path fill="#d9bbff" d="M17 19h17v4H17zm-2 7h21v4H15z"/><circle cx="25" cy="12" r="7" fill="#aa8cff"/><path stroke="#f6e4ff" d="m13 10-6 6h7l-6 7m30-12 5 5h-6l6 6"/>',
  '<path fill="#74465b" d="M8 33h34v8H8zm13-13h10v13H21z"/><path fill="#ff9d9f" d="m12 23 24-13 4 8-24 13z"/><path fill="#ffd187" d="m37 10 9-1-6 9z"/>',
  '<path fill="#ffe48f" d="m25 5 4 12 10-5-4 11 10 3-10 5 4 9-11-3-3 9-5-11-11 4 5-10-9-4 11-4-4-10 10 6z"/><path fill="#ff9657" d="m25 17 3 7 7 2-7 3-3 7-3-7-7-3 7-2z"/>',
];
const coinArt = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="#ffd573" stroke="#9a632e"/><path d="m8 4 3 4-3 4-3-4z" fill="#fff0a6"/></svg>';
function drawDefense(index){
  return '<svg class="defense-art" viewBox="0 0 50 50" aria-hidden="true" stroke="#111a20" stroke-width="1.6" stroke-linejoin="round">'+defenseArt[index]+'</svg>';
}
defs.forEach((def, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = def[0] + ' · ' + def[1] + ' monedas';
  button.setAttribute('aria-label', button.title);
  button.innerHTML = drawDefense(index) + '<small aria-hidden="true">' + coinArt + def[1] + '</small>';
  button.onclick = () => {
    selected = index;
    $('notice').textContent = def[0] + ' · Toca un punto iluminado para colocarla.';
    ui();
  };
  $('shop').append(button);
});
function reset(){token++;clearTimeout(bonusTimer);world.clear();fx=[];cursor=1;showCursor(null);wave=1;phase='prep';paused=false;selected=3;players=names.map((_,id)=>({id,coins:100,hp:100,score:0,alive:true,towers:[],enemies:[],left:0,spawn:0,startHP:100}));$('bonus').hidden=true;$('notice').textContent='Cada jugador empieza con 100 monedas. Construye tus defensas.';ui()}
function chooseSlot(slot) {
  if (!slot || !hasMatch() || sending || paused || !['prep', 'fight'].includes(phase)) return;
  cursor = playerSlots.indexOf(slot);
  if (isGuest()) {
    void sendCommand({action:'build',slot:slot.id,type:selected});
    return;
  }
  $('notice').textContent = build(players[0], slot, selected)
    ? defs[selected][0] + ' desplegada.'
    : 'Elige una posición libre y compatible con la defensa seleccionada.';
  dirty = true;
  ui();
}
function showCursor(slot) {
  ring.visible = Boolean(slot);
  if (slot) ring.position.set(slot.x, .19, slot.z);
}
function pointSlot(event) {
  const rect = canvas.getBoundingClientRect();
  mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  ray.setFromCamera(mouse, cam);
  return gl ? ray.intersectObjects(pickables).map(hit=>hit.object.userData.slot).find(slot=>slot.lane===activeLane()) :
    playerSlots.find(slot => Math.hypot(slot.x - mouse.x * groundWidth/2, slot.z + mouse.y * groundDepth/2) < .58);
}
canvas.onclick = event => chooseSlot(pointSlot(event));
canvas.onpointermove = event => {
  if (event.pointerType === 'mouse') showCursor(pointSlot(event));
};
canvas.onpointerleave = () => showCursor(null);
canvas.onfocus = () => showCursor(playerSlots[cursor]);
canvas.onblur = () => showCursor(null);
canvas.onkeydown = event => {
  const offsets = {ArrowLeft: -3, ArrowRight: 3, ArrowUp: -1, ArrowDown: 1};
  if (event.key in offsets) {
    event.preventDefault();
    const next = cursor + offsets[event.key];
    if (next >= 0 && next < playerSlots.length &&
        (Math.abs(offsets[event.key]) === 3 || Math.floor(next / 3) === Math.floor(cursor / 3))) cursor = next;
    showCursor(playerSlots[cursor]);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    chooseSlot(playerSlots[cursor]);
  }
};
$('reset').onclick = reset;
$('pause').onclick = () => {
  if (!hasMatch() || isGuest() || phase!=='fight') return;
  paused = !paused;
  dirty = true;
  ui();
};
$('start').onclick = () => {
  if (!hasMatch() || isGuest() || phase!=='prep') return;
  for (const p of players.filter(p=>p.alive)) {
    if (p.id===2 || (p.id===1 && !isOnline())) bot(p);
    p.left = 7 + wave*2;
    p.spawn = 0;
    p.startHP = p.hp;
  }
  phase = 'fight';
  dirty = true;
  ui();
};
function raid(player,target) {
  if (phase==='fight'&&!paused&&wave>=3&&player.alive&&players[target].alive&&player.coins>=20) {
    player.coins-=20;
    players[target].left+=5;
    return true;
  }
  return false;
}
for (let i=1;i<=2;i++) $('send'+i).onclick = () => {
  if (!hasMatch()) return;
  const target = opponents()[i-1];
  if (isGuest()) void sendCommand({action:'send',slot:target,type:0});
  else if (raid(players[0],target)) ui();
};

async function sendCommand(command) {
  if (sending) return;
  sending = true;
  const roomId = remote?.id;
  try {
    const state = await online.exchange('command','POST',command);
    if (state && roomId===remote?.id) $('notice').textContent = 'Acción enviada a la partida.';
  } finally {
    if (roomId===remote?.id) sending = false;
    ui();
  }
}
function syncRoom(state) {
  const prior = remote;
  remote = state;
  if (!prior) {
    playerSlots = slots.filter(slot=>slot.lane===activeLane());
    cursor = 1;
    dirty = true;
    $('notice').textContent = isGuest() ? 'Construye en la línea ámbar.' : 'Construye en la línea azul.';
  }
  if (isGuest() && state.board.length && prior?.updatedAt!==state.updatedAt) {
    const {players:nextPlayers,wave:nextWave,phase:nextPhase,paused:nextPause} = state.board[0];
    const ended = phase!=='end'&&nextPhase==='end';
    wave = nextWave;
    phase = nextPhase;
    paused = nextPause;
    nextPlayers.forEach((next,id)=>{
      const current = players[id];
      const towers = new Map(current.towers.map(t=>[t.slot.id+':'+t.type,t]));
      const enemies = new Map(current.enemies.map(e=>[e.id,e]));
      current.towers = next.towers.map(({slot,type})=>{
        const key = slot+':'+type;
        const tower = towers.get(key) ?? {slot:slots[slot],type};
        towers.delete(key);
        tower.g ??= towerModel(tower);
        return tower;
      });
      current.enemies = next.enemies.map(({id:unitId,x,kind})=>{
        const priorEnemy = enemies.get(unitId);
        const enemy = priorEnemy ?? zombie(current,kind);
        enemies.delete(unitId);
        enemy.id = unitId;
        enemy.x = x;
        if (!priorEnemy) enemy.g.position.set(x,.1,zlane(id));
        return enemy;
      });
      for (const obj of [...towers.values(),...enemies.values()]) world.remove(obj.g);
      Object.assign(current,{hp:next.hp,coins:next.coins,score:next.score,alive:next.alive});
    });
    if (ended) reportEnd();
  }
  if (!isGuest()) {
    for (const command of state.commands) {
      if (acknowledged.has(command.id)) continue;
      acknowledged.add(command.id);
      if (phase==='end'||paused) continue;
      if (command.action==='build') build(players[1],slots[command.slot],command.type);
      else raid(players[1],command.slot);
    }
  }
  ui();
}
let syncBusy = false;
async function publish(now) {
  if (!isOnline() || !remote?.ready || isGuest() || syncBusy || now-lastHeartbeat<800) return;
  if (phase==='end' && !dirty && !acknowledged.size) return;
  lastHeartbeat = now;
  syncBusy = true;
  const roomId = remote.id;
  const ack = [...acknowledged];
  const snapshot = {wave,phase,paused,players:players.map(p=>({
    hp:Math.max(0,p.hp), coins:p.coins, score:p.score, alive:p.alive,
    towers:p.towers.map(t=>({slot:t.slot.id,type:t.type})),
    enemies:p.enemies.map(e=>({id:e.id,x:e.x,kind:e.k})),
  }))};
  dirty = false;
  try {
    const result = await online.exchange('snapshot','PUT',{snapshot,acknowledged:ack});
    if (remote?.id!==roomId) return;
    if (result) ack.forEach(id=>acknowledged.delete(id));
    else dirty = true;
  } finally {
    syncBusy = false;
  }
}
function reportEnd() {
  const winner = players.find(p=>p.alive);
  $('notice').textContent = winner ? 'Ganador: '+baseName(winner.id) : 'Todos eliminados';
  if (!isOnline()) document.dispatchEvent(new Event('nexus-game-finished'));
}
function changeMode() {
  online.leave();
  remote = undefined;
  sending = false;
  acknowledged = new Set();
  playerSlots = slots.filter(slot=>slot.lane===0);
  $('online-room').hidden = !isOnline();
  reset();
  if (isOnline()) online.open();
}
mode.addEventListener('change',changeMode);
const query = new URL(location.href).searchParams;
const invite = query.get('room');
if (invite || query.get('mode')==='online') mode.value='online';
if (invite) {
  $('invite-code').value=invite;
  $('join-private').open=true;
}
function bonus(){phase='bonus';let mine=++token;let p=players[0];if(!p.alive){next();return}$('bonus').hidden=false;$('bonusTitle').textContent='Tiro al blanco · 15 segundos';let hits=0,active=0,grid=document.createElement('div');grid.className='targets';$('mini').replaceChildren(grid);for(let i=0;i<12;i++){let b=document.createElement('button');b.textContent='◎';b.onclick=()=>{if(token!==mine||phase!=='bonus'||active!==i)return;hits++;choose();$('message').textContent=hits+' aciertos'};grid.append(b)}function choose(){grid.children[active].classList.remove('active');active=(active+1+Math.floor(Math.random()*11))%12;grid.children[active].classList.add('active')}choose();$('message').textContent='Pulsa los blancos iluminados.';bonusTimer=setTimeout(()=>{if(token!==mine)return;let ranking=players.filter(q=>q.alive).map(q=>({q,h:q.id===0?hits:5+Math.floor(Math.random()*16)})).sort((a,b)=>b.h-a.h);ranking.forEach((x,i)=>{x.q.coins+=[50,30,15][i];x.q.score+=x.h});$('message').textContent='Resultados: '+ranking.map((x,i)=>names[x.q.id]+' +'+[50,30,15][i]).join(' · ');let b=document.createElement('button');b.textContent='Siguiente oleada';b.onclick=next;$('mini').replaceChildren(b);ui()},15000);ui()}
function next(){token++;wave++;dirty=true;phase='prep';$('bonus').hidden=true;ui()}
function tick(dt){for(let f of fx){f.ttl-=dt;if(f.ttl<=0)world.remove(f.m);else if(f.pulse)f.m.scale.setScalar(1+(1-f.ttl/.25)*2.5);}fx=fx.filter(f=>f.ttl>0);if (isGuest()) {
  for (const player of players) for (const enemy of player.enemies) {
    const offset = enemy.x-enemy.g.position.x;
    enemy.g.position.x += offset*Math.min(1,dt*7);
    if (Math.abs(offset)>.015) walking(enemy,last/1000);
  }
  return;
}if(phase!=='fight'||paused)return;clock+=dt;for(let p of players.filter(p=>p.alive)){p.spawn-=dt;if(p.left>0&&p.spawn<=0){let k=wave%5===0&&p.left===1?2:(p.left%5===0?2:p.left%3===0?1:wave>3&&p.left%4===0?3:0);p.enemies.push(zombie(p,k));p.left--;p.spawn=Math.max(.42,1.1-wave*.04)}for(let t of p.towers){let d=defs[t.type];t.cd-=dt;if(t.cd>0||d[6]==='block')continue;let targets=p.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-t.slot.x,zlane(p.id)-t.slot.z)<=d[4]).sort((a,b)=>a.x-b.x);if(!targets.length)continue;let first=targets[0],hit=d[6]==='area'?targets.filter(e=>Math.abs(e.x-first.x)<1.2):d[6]==='chain'?targets.slice(0,3):d[6]==='flame'||d[6]==='mine'?targets:targets.slice(0,1);for(let e of hit){e.hp-=d[2];if(d[6]==='spike')e.slow=1;effect(t.slot.x,t.slot.z,e.x,zlane(p.id),d[5],d[6])}t.cd=d[3];if(d[6]==='mine')t.hp=0}
for(let e of p.enemies){if(e.hp<=0){p.coins+=[3,4,10,7][e.k];p.score+=10;world.remove(e.g);continue}let block=p.towers.find(t=>defs[t.type][6]==='block'&&t.hp>0&&Math.abs(t.slot.x-e.x)<.42);if(block){block.hp-=dt*(e.k===2?45:18)}else e.x-=dt*[.8,1.5,.45,.72][e.k]*(e.slow>0?.5:1);e.slow-=dt;e.g.position.set(e.x,.1,zlane(p.id));if (!block) walking(e,clock);if(e.x< -7.7){p.hp-=e.k===2?20:8;e.hp=0;world.remove(e.g)}}p.enemies=p.enemies.filter(e=>e.hp>0);for(let t of p.towers)if(t.hp<=0)world.remove(t.g);p.towers=p.towers.filter(t=>t.hp>0);if(p.hp<=0){p.alive=false;for(let e of p.enemies)world.remove(e.g);p.enemies=[];p.left=0}}
let live=players.filter(p=>p.alive);if(live.length<=1){phase='end';dirty=true;reportEnd();ui();return}if(live.every(p=>!p.left&&!p.enemies.length)){for(let p of live)p.coins+=25+(p.hp===p.startHP?15:0);if(isOnline())next();else bonus()}}
let width = 0, height = 0, lastUI = 0;
function resizeBoard() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  renderer.setSize(width,height,false);
  const aspect = width/Math.max(1,height);
  const tilt = Math.max(0,Math.min(1,(aspect-1.8)/1.1));
  const vertical = Math.max(5.7-1.35*tilt,10/aspect);
  cam.position.set(0,26-9.5*tilt,15+9*tilt);
  cam.lookAt(0,0,0);
  Object.assign(cam,{left:-vertical*aspect,right:vertical*aspect,top:vertical,bottom:-vertical});
  cam.updateProjectionMatrix();
}
function frame(time) {
  const dt = Math.min(.05,(time-last)/1000||0);
  last = time;
  tick(dt);
  void publish(time);
  if (time-lastUI>200) {
    ui();
    lastUI = time;
  }
  if (canvas.clientWidth!==width || canvas.clientHeight!==height) resizeBoard();
  renderer.render(scene,cam);
  requestAnimationFrame(frame);
}
changeMode();
requestAnimationFrame(frame);

function createFlatRenderer(surface) {
  const ctx = surface.getContext('2d');
  const color = value => '#'+value.toString(16).padStart(6,'0');
  const pos = (x,z) => [(x/groundWidth+.5)*surface.width,(z/groundDepth+.5)*surface.height];
  function marker(x,z,unit,paint) {
    const [px,py] = pos(x,z);
    ctx.strokeStyle = paint;
    ctx.lineWidth = Math.max(1,unit*.06);
    ctx.strokeRect(px-unit*.26,py-unit*.26,unit*.52,unit*.52);
  }
  function silhouette(x,z,unit,coat) {
    const [px,py] = pos(x,z);
    ctx.fillStyle = '#0c1111';
    ctx.beginPath();
    ctx.ellipse(px,py+unit*.18,unit*.36,unit*.21,0,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = coat;
    ctx.fillRect(px-unit*.11,py-unit*.16,unit*.34,unit*.32);
    ctx.fillStyle = '#a4a775';
    ctx.beginPath();
    ctx.arc(px-unit*.15,py,unit*.13,0,Math.PI*2);
    ctx.fill();
  }
  return {
    setSize(width,height) {
      surface.width = Math.max(1,width);
      surface.height = Math.max(1,height);
    },
    render() {
      const w = surface.width, h = surface.height, unit = Math.min(w/groundWidth,h/groundDepth);
      ctx.drawImage(ground,0,0,w,h);
      for (const p of players) {
        const z = zlane(p.id);
        const [baseX,baseY] = pos(-8.45,z);
        const [gateX,gateY] = pos(8.3,z);
        ctx.fillStyle = '#4b5c56';
        ctx.fillRect(baseX-unit*.54,baseY-unit*.69,unit*1.08,unit*1.38);
        ctx.fillStyle = color(colors[p.id]);
        ctx.fillRect(baseX-unit*.35,baseY-unit*.12,unit*.7,unit*.24);
        ctx.fillStyle = '#c78b52';
        ctx.fillRect(gateX-unit*.14,gateY-unit*.76,unit*.28,unit*1.52);
        for (const slot of playerSlots) {
          if (p.id===slot.lane && slot.hint.visible) marker(slot.x,slot.z,unit,color(colors[p.id]));
        }
        for (const t of p.towers) {
          const [tx,ty]=pos(t.slot.x,t.slot.z);
          ctx.fillStyle='#1b2525';
          ctx.fillRect(tx-unit*.31,ty-unit*.28,unit*.62,unit*.56);
          ctx.fillStyle=color(defs[t.type][5]);
          ctx.fillRect(tx-unit*.2,ty-unit*.15,unit*.4,unit*.30);
          if (!t.slot.path) ctx.fillRect(tx,ty-unit*.045,unit*.58,unit*.09);
        }
        for (const e of p.enemies) silhouette(e.g.position.x,z,unit*(e.k===2?1.45:1),['#81795c','#9a6546','#738d8d','#897088'][e.k]);
      }
      if (ring.visible) marker(ring.position.x,ring.position.z,unit*1.35,'#d8f478');
    },
  };
}
