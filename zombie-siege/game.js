import { onlineChess } from '/chess-pro/online.mjs';
import * as T from '/vendor/three.module.js';
const $=x=>document.getElementById(x),canvas=$('board');
const defs=[['Barricada',10,0,1,0,0x94633d,'block'],['Mina',15,95,1,.6,0xe4ad44,'mine'],['Púas',20,5,.5,.65,0x9caebc,'spike'],['Cañón',35,30,1.1,3.3,0xffb45b,'gun'],['Ametralladora',45,8,.23,2.8,0x52d8ff,'rapid'],['Lanzagranadas',55,24,1.35,3.2,0xc8ed65,'area'],['Lanzallamas',65,9,.3,1.65,0xff713e,'flame'],['Francotirador',70,72,2.1,5,0xd4e5ff,'sniper'],['Tesla',85,28,.85,3,0xb38aff,'chain'],['Lanzacohetes',95,65,2.1,4,0xff7488,'area'],['Bombardeo',120,180,1,2.5,0xffdc76,'bomb']];
const names=['Tú','Atlas · BOT','Nova · BOT'],colors=[0x4ba9ff,0xf2ba57,0xbe90ff],zlane=i=>(i-1)*3.65;
const gl=canvas.getContext('webgl2',{antialias:true});
const renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true}):createFlatRenderer(canvas);
if(gl){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
}
const scene=new T.Scene();scene.background=new T.Color(0x0b151b);const cam=new T.OrthographicCamera(-11,11,7,-7,.1,100);cam.position.set(0,24,16);cam.lookAt(0,0,0);scene.add(new T.HemisphereLight(0xaedcff,0x35464a,1.8));const sun=new T.DirectionalLight(0xffd19a,2.3);sun.position.set(-9,16,-7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:45});sun.shadow.bias=-.0005;scene.add(sun);
const materials=new Map();function mat(c){if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.65,metalness:.12}));return materials.get(c)}
const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,14),ball=new T.SphereGeometry(1,12,8);function mesh(p,geo,c,x,y,z,a,b,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(a,b,d);m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
const box=(p,c,x,y,z,a,b,d)=>mesh(p,cube,c,x,y,z,a,b,d),cyl=(p,c,x,y,z,a,b)=>mesh(p,cylinder,c,x,y,z,a,b,a),orb=(p,c,x,y,z,a,b=a,d=a)=>mesh(p,ball,c,x,y,z,a,b,d);
const slots = [], pickables = [];
const pathTypes = ['block', 'mine', 'spike', 'bomb'];
const terrain = new T.Group();
scene.add(terrain);
box(terrain, 0x18232b, 0, -.55, 0, 18.8, 1, 12.3);
box(terrain, 0x253438, 0, -.05, 0, 18.5, .14, 12);
box(terrain, 0x0b151b, 0, -1.1, 0, 100, .1, 100);
for (let lane = 0; lane < 3; lane++) {
  const z = zlane(lane);
  const team = colors[lane];
  box(terrain, 0x161e24, 0, .04, z, 17.5, .09, 1.65);
  for (const side of [-1, 1]) {
    box(terrain, lane === 0 ? 0x459cc1 : 0x50636c, 0, .11, z + side * .83, 17.5, .04, .06);
    for (let x = -8; x <= 8; x += 2) {
      box(terrain, 0x62696a, x, .10, z + side * .58, .63, .018, .056);
    }
    for (let x = -7.8; x <= 8; x += 2.6) {
      box(terrain, 0x2a373e, x, .18, z + side * 1.7, 1.9, .29, .21);
      box(terrain, 0x60747a, x, .34, z + side * 1.7, 1.78, .025, .21);
    }
  }
  for (let column = 0; column < 6; column++) {
    for (const side of [-1, 0, 1]) {
      const x = -6.5 + column * 2.15;
      const zz = z + side * 1.18;
      const marker = cyl(terrain, lane === 0 ? (side ? 0x416b85 : 0x315264) : 0x37464c, x, .12, zz, side ? .42 : .33, .10);
      cyl(terrain, lane === 0 ? (side ? 0x84d9ff : 0x71a9c9) : 0x627376, x, .174, zz, side ? .31 : .23, .012);
      const slot = { id: slots.length, lane, x, z: zz, path: side === 0 };
      marker.userData.slot = slot;
      slots.push(slot);
      pickables.push(marker);
    }
  }
  for (const x of [-8.35, 8.3]) {
    box(terrain, 0x26343d, x, .5, z, .8, 1, 1.86);
    box(terrain, x < 0 ? team : 0xff7747, x, .68, z, .83, .10, 1.82);
    box(terrain, 0x425763, x, 1.02, z, .95, .16, 2.0);
    for (const side of [-1, 1]) {
      box(terrain, 0x182329, x, .55, z + side * .76, 1.04, 1.05, .18);
      box(terrain, x < 0 ? team : 0xff7747, x, 1.13, z + side * .76, .40, .12, .22);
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
function towerModel(t){let g=new T.Group(),d=defs[t.type],c=d[5];world.add(g);g.position.set(t.slot.x,.17,t.slot.z);if(d[6]==='block'){for(let j=0;j<3;j++)box(g,c,0,.22+j*.19,0,.32,.17,.85);for(let z of [-.32,.32])box(g,0x5d4b36,0,.38,z,.37,.75,.09)}else if(d[6]==='mine'||d[6]==='spike'){cyl(g,c,0,.08,0,.26,.14);for(let j=0;j<5;j++)cyl(g,0x384c54,0,.16,-.26+j*.13,.035,.17)}else{cyl(g,0x364849,0,.12,0,.39,.24);cyl(g,c,0,.27,0,.34,.09);box(g,0x51636a,0,.52,0,.48,.4,.45);box(g,c,0,.76,0,.38,.12,.35);for(let j=0;j<(d[6]==='rapid'?2:1);j++)box(g,0x26343a,.42,.58,j*.18,.7,.14,.14)}return g}
function zombie(p,k){let g=new T.Group(),size=[1,.78,1.45,1.1][k];world.add(g);const skin=[0x8da960,0xabb777,0x718d68,0x9d8a58][k];const coat=[0x3b564b,0x74513d,0x46566a,0x655375][k];box(g,coat,0,.47,0,.33,.45,.37);orb(g,skin,0,.84,0,.19,.20,.19);for(const z of [-.075,.075])box(g,0xf7b866,-.16,.87,z,.052,.032,.037);box(g,0x263434,0,.58,0,.34,.05,.4);for(let z of [-.13,.13]){box(g,0x454a50,0,.15,z,.12,.3,.12);box(g,skin,-.2,.52,z,.44,.12,.12)}g.scale.setScalar(size);const hp=[30,18,110,65][k]+wave*7;return {g,id:++enemyId,x:7.6,hp,max:hp,k,slow:0}}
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
defs.forEach((def, index) => {
  const button = document.createElement('button');
  button.innerHTML = '<b>' + def[0] + '</b><small>' + def[1] + ' <span aria-label="monedas">◈</span></small>';
  button.onclick = () => {
    selected = index;
    $('notice').textContent = def[0] + (pathTypes.includes(def[6]) ? ' · Coloca en tu camino.' : ' · Coloca a un lado de tu camino.');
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
    playerSlots.find(slot => Math.hypot(slot.x - mouse.x * 9, slot.z + mouse.y * 6) < .58);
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
    enemy.g.position.x += (enemy.x-enemy.g.position.x)*Math.min(1,dt*7);
  }
  return;
}if(phase!=='fight'||paused)return;clock+=dt;for(let p of players.filter(p=>p.alive)){p.spawn-=dt;if(p.left>0&&p.spawn<=0){let k=wave%5===0&&p.left===1?2:(p.left%5===0?2:p.left%3===0?1:wave>3&&p.left%4===0?3:0);p.enemies.push(zombie(p,k));p.left--;p.spawn=Math.max(.42,1.1-wave*.04)}for(let t of p.towers){let d=defs[t.type];t.cd-=dt;if(t.cd>0||d[6]==='block')continue;let targets=p.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-t.slot.x,zlane(p.id)-t.slot.z)<=d[4]).sort((a,b)=>a.x-b.x);if(!targets.length)continue;let first=targets[0],hit=d[6]==='area'?targets.filter(e=>Math.abs(e.x-first.x)<1.2):d[6]==='chain'?targets.slice(0,3):d[6]==='flame'||d[6]==='mine'?targets:targets.slice(0,1);for(let e of hit){e.hp-=d[2];if(d[6]==='spike')e.slow=1;effect(t.slot.x,t.slot.z,e.x,zlane(p.id),d[5],d[6])}t.cd=d[3];if(d[6]==='mine')t.hp=0}
for(let e of p.enemies){if(e.hp<=0){p.coins+=[3,4,10,7][e.k];p.score+=10;world.remove(e.g);continue}let block=p.towers.find(t=>defs[t.type][6]==='block'&&t.hp>0&&Math.abs(t.slot.x-e.x)<.42);if(block){block.hp-=dt*(e.k===2?45:18)}else e.x-=dt*[.8,1.5,.45,.72][e.k]*(e.slow>0?.5:1);e.slow-=dt;e.g.position.set(e.x,.1,zlane(p.id));if(!reducedMotion){const stride=Math.sin(clock*10+e.x);e.g.position.y+=Math.abs(stride)*.05;e.g.rotation.z=stride*.12;}if(e.x< -7.7){p.hp-=e.k===2?20:8;e.hp=0;world.remove(e.g)}}p.enemies=p.enemies.filter(e=>e.hp>0);for(let t of p.towers)if(t.hp<=0)world.remove(t.g);p.towers=p.towers.filter(t=>t.hp>0);if(p.hp<=0){p.alive=false;for(let e of p.enemies)world.remove(e.g);p.enemies=[];p.left=0}}
let live=players.filter(p=>p.alive);if(live.length<=1){phase='end';dirty=true;reportEnd();ui();return}if(live.every(p=>!p.left&&!p.enemies.length)){for(let p of live)p.coins+=25+(p.hp===p.startHP?15:0);if(isOnline())next();else bonus()}}
let w=0,h=0,lastUI=0;function frame(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;tick(dt);void publish(t);if(t-lastUI>200){ui();lastUI=t}if(canvas.clientWidth!==w||canvas.clientHeight!==h){w=canvas.clientWidth;h=canvas.clientHeight;renderer.setSize(w,h,false);let a=w/Math.max(1,h),v=Math.max(5.7,9.65/a);Object.assign(cam,{left:-v*a,right:v*a,top:v,bottom:-v});cam.updateProjectionMatrix()}renderer.render(scene,cam);requestAnimationFrame(frame)}changeMode();requestAnimationFrame(frame);

function createFlatRenderer(surface) {
  const ctx=surface.getContext('2d');
  const color=value=>'#'+value.toString(16).padStart(6,'0');
  function pos(x,z){return[(x+9)/18*surface.width,(z+6)/12*surface.height];}
  function mark(x,z,r,paint){ctx.beginPath();ctx.fillStyle=paint;ctx.arc(...pos(x,z),r,0,Math.PI*2);ctx.fill();}
  return {
    setSize(width,height){surface.width=Math.max(1,width);surface.height=Math.max(1,height);},
    render(){
      const w=surface.width,h=surface.height,unit=Math.min(w/18,h/12);
      ctx.fillStyle='#17262c';ctx.fillRect(0,0,w,h);
      for(const p of players){
        const z=zlane(p.id),y=pos(0,z)[1];
        ctx.fillStyle='#344450';ctx.fillRect(w*.03,y-unit*.55,w*.94,unit*1.1);
        mark(-8,z,unit*.5,color(colors[p.id]));
        for(const slot of slots.filter(slot=>slot.lane===p.id))mark(slot.x,slot.z,unit*.29,slot.path?'#547486':p.id?'#52616a':'#8ddfff');
        if (ring.visible && p.id === activeLane()) mark(ring.position.x, ring.position.z, unit*.43, '#d8f478');
        for(const t of p.towers)mark(t.slot.x,t.slot.z,unit*.4,color(defs[t.type][5]));
        for(const e of p.enemies)mark(e.x,z,unit*(e.k===2?.38:.23),'#a8db77');
      }
    },
  };
}
