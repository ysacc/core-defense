const $=id=>document.getElementById(id);
const target=$('click-target');
const storageKey='nexus-best-click-sprint';
let duration=10000, practicing=false;
let best=0, clicks=0, ends=0, frame, deadline;
try { best=Math.max(0,Number(localStorage.getItem(storageKey))||0); } catch {}
$('best').textContent=best;

function timeLeft(now) {
  return Math.max(0,ends-now);
}

function finish() {
  if(!ends)return;
  ends=0;
  cancelAnimationFrame(frame);
  clearTimeout(deadline);
  target.disabled=true;
  $('new').disabled=false;
  $('new').textContent='Otra partida';
  $('training').disabled=false;
  $('time').textContent='0,0 s';
  $('time-bar').value=0;
  if(practicing){
    $('status').textContent='Práctica: '+clicks+(clicks===1?' clic':' clics')+' en 20 s. Tu récord de clasificación sigue en '+best+'.';
    return;
  }
  const improved=clicks>best;
  if(improved){
    best=clicks;
    try { localStorage.setItem(storageKey,String(best)); } catch {}
    $('best').textContent=best;
  }
  $('status').textContent=clicks+' clics · '+(clicks/10).toLocaleString('es',{minimumFractionDigits:1})+
    ' por segundo'+(improved?' · Nuevo récord personal':'');
  document.dispatchEvent(new Event('nexus-game-finished'));
}
function tick(now) {
  const left=timeLeft(now);
  if(!left){finish();return}
  $('time').textContent=(left/1000).toLocaleString('es',{minimumFractionDigits:1,maximumFractionDigits:1})+' s';
  $('time-bar').value=left;
  frame=requestAnimationFrame(tick);
}
function start(training){
  if(ends)return;
  practicing=training;
  duration=training?20000:10000;
  $('time-bar').max=duration;
  clicks=0;
  $('clicks').textContent=clicks;
  $('status').textContent='¡En marcha!';
  $('new').disabled=true;
  $('training').disabled=true;
  target.disabled=false;
  target.focus({preventScroll:true});
  ends=performance.now()+duration;
  deadline=setTimeout(finish,duration);
  frame=requestAnimationFrame(tick);
}
$('new').onclick=()=>start(false);
$('training').onclick=()=>start(true);
import('/nexus-auth.mjs').then(async client=>{
  if(!await client.session())return;
  const inventory=await client.api('/me/purchases');
  if(inventory.some(item=>item.item_slug==='click-practice'))$('training').hidden=false;
}).catch(()=>{});
target.onclick=()=>{
  if(!ends)return;
  if(!timeLeft(performance.now())){finish();return}
  $('clicks').textContent=++clicks;
};
target.onkeydown=event=>{
  if(event.repeat&&['Enter',' '].includes(event.key))event.preventDefault();
};
