const get=id=>document.getElementById(id);
const track=get('track'),start=get('new'),fire=get('fire'),status=get('status');
const key='nexus:pulso-orbital:best';
let best=0;
try {best=Math.max(0,Math.min(8,Number(localStorage.getItem(key))||0));} catch {}
let active=false,attempt=0,hits=0,started=0;
const position=time=>{
  const travel=((time-started)/(1300-attempt*85))%2;
  return travel<=1?travel:2-travel;
};
function record(){get('record').textContent='Récord en este dispositivo · '+best+'/8';}
function paint(time){
  if(!active)return;
  track.style.setProperty('--position',(position(time)*100)+'%');
  requestAnimationFrame(paint);
}
start.onclick=()=>{
  if(active)return;
  active=true;
  attempt=0;
  hits=0;
  started=performance.now();
  start.disabled=true;
  fire.disabled=false;
  status.textContent='Pulso 1 de 8';
  fire.focus();
  requestAnimationFrame(paint);
};
fire.onclick=()=>{
  if(!active)return;
  const time=performance.now();
  const aligned=Math.abs(position(time)-.5)<=.08;
  if(aligned)hits++;
  attempt++;
  if(attempt===8){
    active=false;
    start.disabled=false;
    fire.disabled=true;
    start.textContent='Jugar de nuevo';
    status.textContent='Fin de la ronda · '+hits+' de 8 pulsos alineados';
    best=Math.max(best,hits);
    try {localStorage.setItem(key,String(best));} catch {}
    record();
    start.focus();
    document.dispatchEvent(new Event('nexus-game-finished'));
    return;
  }
  started=time;
  status.textContent=(aligned?'Alineado. ':'Fuera de la ventana. ')+'Pulso '+(attempt+1)+' de 8';
};
document.addEventListener('keydown',event=>{
  if(event.code!=='Space'||!active)return;
  event.preventDefault();
  if(!event.repeat)fire.click();
});
record();
