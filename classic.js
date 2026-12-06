import {readBoard,writeBoard} from './save-2048.mjs';
const $=id=>document.getElementById(id),root=$('play'),status=$('status'),id=document.body.dataset.game;let cleanup=()=>{};const say=t=>{
  status.textContent=t;
  if (/^(¡Completado|¡Ganaste|La IA gana|Empate|¡Mina|¡Campo despejado|Fin ·|¡Victoria)/.test(t) || t.endsWith(' · Fin de partida'))
    document.dispatchEvent(new Event('nexus-game-finished'));
};function button(t,fn){const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b}function grid(n){root.replaceChildren();const g=document.createElement('div');g.className='tiles';g.style.gridTemplateColumns='repeat('+n+',1fr)';root.append(g);return g}function best(n){try{let v=Math.max(n,Number(localStorage.getItem('nexus-best-'+id))||0);localStorage.setItem('nexus-best-'+id,v);return v}catch{return n}}
function merge(resume=false){const saved=resume?readBoard():null;let a=saved?.tiles??Array(16).fill(0),score=saved?.score??0,savedAt=saved?.savedAt??(resume?0:Date.now());
const blocked=()=>!a.includes(0)&&!a.some((v,i)=>(i%4<3&&v===a[i+1])||v===a[i+4]);
let over=blocked(),winning=a.some(value=>value>=2048);
function save(){writeBoard({schema:1,tiles:a,score,savedAt});}function spawn(){let empty=a.map((v,i)=>v?null:i).filter(i=>i!==null);if(empty.length)a[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<.9?2:4}function move(dir){if(over)return;let old=a.join();for(let i=0;i<4;i++){let ix=Array.from({length:4},(_,j)=>dir==='left'?i*4+j:dir==='right'?i*4+3-j:dir==='up'?j*4+i:(3-j)*4+i),v=ix.map(k=>a[k]).filter(Boolean),out=[];for(let j=0;j<v.length;j++){if(v[j]===v[j+1]){out.push(v[j]*2);score+=v[j]*2;j++}else out.push(v[j])}ix.forEach((k,j)=>a[k]=out[j]||0)}if(a.includes(2048))winning=true;if(old!==a.join()){spawn();savedAt=Date.now();}over=blocked();save();draw()}function draw(){let g=grid(4);a.forEach(v=>{let b=document.createElement('div');b.className='tile';b.textContent=v||'';b.style.background=v?'hsl('+((Math.log2(v)*38+160)%360)+' 55% 33%)':'#252b40';g.append(b)});say('Puntos: '+score+' · Récord: '+best(score)+(over?' · Fin de partida':winning?' · ¡Llegaste a 2048!':''));let controls=document.createElement('div');controls.className='controls';['left','up','down','right'].forEach((d,i)=>controls.append(button(['←','↑','↓','→'][i],()=>move(d))));root.append(controls)}const key=e=>{let d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];if(d&&!e.target.closest('input,button,summary,a')){e.preventDefault();move(d)}};let touch;
const down=e=>{if(e.pointerType==='touch'&&e.target.closest('.tiles'))touch={x:e.clientX,y:e.clientY};};
const up=e=>{if(!touch)return;const x=e.clientX-touch.x,y=e.clientY-touch.y;touch=null;if(Math.max(Math.abs(x),Math.abs(y))<22)return;move(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'));};
const cancel=()=>{touch=null;};
root.style.touchAction='none';
root.addEventListener('pointerdown',down);root.addEventListener('pointerup',up);root.addEventListener('pointercancel',cancel);
document.addEventListener('keydown',key);
cleanup=()=>{root.removeEventListener('pointerdown',down);root.removeEventListener('pointerup',up);root.removeEventListener('pointercancel',cancel);document.removeEventListener('keydown',key);};if(!saved){spawn();spawn();}save();draw()}
function memory(){let a=Array.from({length:16},(_,i)=>Math.floor(i/2));for(let i=15;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}let open=[],matched=new Set(),moves=0,timer;const icons=['◆','☀','♞','★','☾','✿','⚡','♥'];function draw(){let g=grid(4);a.forEach((v,i)=>{let shown=open.includes(i)||matched.has(i),b=button(shown?icons[v]:'?',()=>{if(open.length===2||shown)return;open.push(i);if(open.length===2){moves++;if(a[open[0]]===a[open[1]]){open.forEach(k=>matched.add(k));open=[];if(matched.size===16){try{const prior=Number(localStorage.getItem('nexus-best-memoria'));localStorage.setItem('nexus-best-memoria',String(prior?Math.min(prior,moves):moves))}catch{}}}else timer=setTimeout(()=>{open=[];draw()},700)}draw()});b.className='tile';b.style.background=shown?'#6553a2':'#303b58';g.append(b)});say(matched.size===16?'¡Completado en '+moves+' intentos!':'Parejas: '+matched.size/2+'/8 · Intentos: '+moves)}cleanup=()=>clearTimeout(timer);draw()}
function tic(){const local=$('tic-mode')?.value==='local';let turn='X',a=Array(9).fill(''),done=false;const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],win=b=>wins.some(w=>w.every(i=>a[i]===b));function end(){if(win('X')){say(local?'¡Ganaste, jugador X!':'¡Ganaste!');return true}if(win('O')){say(local?'¡Ganaste, jugador O!':'La IA gana.');return true}if(a.every(Boolean)){say('Empate.');return true}return false}function bot(){let free=a.map((v,i)=>v?-1:i).filter(i=>i>=0);for(let p of ['O','X'])for(let i of free){a[i]=p;let w=win(p);a[i]='';if(w){a[i]='O';return}}a[free.includes(4)?4:free[Math.floor(Math.random()*free.length)]]='O'}function draw(){let g=grid(3);a.forEach((v,i)=>{let b=button(v||'·',()=>{if(done||a[i])return;a[i]=turn;done=end();if(!done&&local){turn=turn==='X'?'O':'X';say('Turno: '+turn)}else if(!done){bot();done=end()}draw()});b.className='tile';g.append(b)})}say('Tu turno: X');draw()}
function mines(){let n=9,count=Number($('difficulty')?.value)||10,m=new Set(),opened=new Set(),flags=new Set(),done=false,flag=false,started=false;function near(i){let r=Math.floor(i/n),c=i%n,out=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if((x||y)&&r+x>=0&&r+x<n&&c+y>=0&&c+y<n)out.push((r+x)*n+c+y);return out}function reveal(i){if(opened.has(i)||flags.has(i))return;opened.add(i);if(m.has(i)){done=true;say('¡Mina! Fin de partida.');return}if(!near(i).some(k=>m.has(k)))near(i).forEach(reveal)}function draw(){let g=grid(n);a:for(let i=0;i<n*n;i++){let v=near(i).filter(k=>m.has(k)).length,b=button(flags.has(i)?'⚑':opened.has(i)?m.has(i)?'✹':v||'':done&&m.has(i)?'✹':'·',()=>{if(done)return;if(flag){if(!opened.has(i)){flags.has(i)?flags.delete(i):flags.add(i)}draw();return}if(flags.has(i))return;if(!started){started=true;while(m.size<count){let k=Math.floor(Math.random()*n*n);if(k!==i&&!near(i).includes(k))m.add(k)}}reveal(i);if(!done&&opened.size===n*n-count){done=true;say('¡Campo despejado!')}else if(!done)say('Casillas: '+opened.size+'/'+(n*n-count));draw()});b.className='mine';if(opened.has(i))b.style.background='#56617a';g.append(b)}root.append(button(flag?'Modo: marcar minas':'Modo: abrir casillas',()=>{flag=!flag;draw()}))}say('Encuentra las '+count+' minas.');draw()}
function snake(){let body=[[5,5],[4,5],[3,5]],dir=[1,0],next=dir,food=[10,5],score=0,dead=false,started=false,paused=false;root.replaceChildren();let c=document.createElement('canvas');c.width=c.height=360;c.style.cssText='width:100%;max-width:420px;display:block;margin:auto;background:#17283a;border-radius:12px';root.append(c);let ctx=c.getContext('2d'),controls=document.createElement('div');controls.className='controls';function turn(x,y){if(paused||dead)return;if(x!==-dir[0]||y!==-dir[1])next=[x,y];started=true}[[0,-1,'↑'],[-1,0,'←'],[0,1,'↓'],[1,0,'→']].forEach(([x,y,t])=>controls.append(button(t,()=>turn(x,y))));const pause=button('Pausa',()=>{if(!started||dead)return;paused=!paused;pause.textContent=paused?'Reanudar':'Pausa';say(paused?'En pausa':'Puntos '+score);});controls.append(pause);root.append(controls);const backdrop=document.createElement('canvas');
backdrop.width=backdrop.height=360;
const field=backdrop.getContext('2d');
const gradient=field.createRadialGradient(180,150,8,180,150,255);
gradient.addColorStop(0,'#213f40');
gradient.addColorStop(1,'#101c2b');
field.fillStyle=gradient;
field.fillRect(0,0,360,360);
field.fillStyle='#9de5d52e';
for(let y=10;y<360;y+=20)for(let x=10;x<360;x+=20)field.fillRect(x,y,1,1);
function draw(){
  ctx.drawImage(backdrop,0,0);
  const [foodX,foodY]=food.map(value=>value*20+10);
  ctx.fillStyle='#ff9b86';
  ctx.beginPath();
  ctx.arc(foodX,foodY,6,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle='#ffddd2';
  ctx.fillRect(foodX-2,foodY-3,2,2);
  for(let i=body.length-1;i>=0;i--){
    const [x,y]=body[i].map(value=>value*20);
    ctx.fillStyle=i?'#68ba9a':'#d2ff9e';
    ctx.beginPath();
    ctx.roundRect(x+1,y+1,18,18,5);
    ctx.fill();
    if(i===0){
      ctx.fillStyle='#162c2f';
      const [dx,dy]=dir;
      for(const side of [-1,1]){
        ctx.beginPath();
        ctx.arc(x+10+dx*4-dy*4*side,y+10+dy*4+dx*4*side,1.7,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
}
function step(){if(dead||paused||!started||document.hidden)return;dir=next;let p=[body[0][0]+dir[0],body[0][1]+dir[1]],eat=p[0]===food[0]&&p[1]===food[1];if(p.some(x=>x<0||x>=18)||(eat?body:body.slice(0,-1)).some(q=>q[0]===p[0]&&q[1]===p[1])){dead=true;say('Fin · Puntos '+score+' · Récord '+best(score));return}body.unshift(p);if(!eat)body.pop();else{score++;if(body.length===324){dead=true;say('¡Victoria! '+score);best(score);return}do{food=[Math.floor(Math.random()*18),Math.floor(Math.random()*18)]}while(body.some(q=>q[0]===food[0]&&q[1]===food[1]));say('Puntos '+score+' · Récord '+best(score))}draw()}let timer=setInterval(step,Number($('difficulty')?.value)||170),key=e=>{let d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(d&&!e.target.closest('input,button,summary,a')){e.preventDefault();turn(...d)}};document.addEventListener('keydown',key);cleanup=()=>{clearInterval(timer);document.removeEventListener('keydown',key)};say('Elige una dirección para comenzar.');draw()}
const modes={'2048':merge,'memoria':memory,'tres-en-raya':tic,'buscaminas':mines,'snake':snake};function start(resume=false){cleanup();cleanup=()=>{};modes[id](resume===true)}$('restart').onclick=start;start(true);
if($('difficulty'))$('difficulty').onchange=start;
if($('tic-mode'))$('tic-mode').onchange=start;
if(id==='2048')document.addEventListener('nexus-progress-restored',()=>start(true));
