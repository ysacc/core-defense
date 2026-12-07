const button = document.querySelector('#partner-launch');
const slot = document.querySelector('#partner-frame');
const status = document.querySelector('#partner-status');
const stop = document.querySelector('#partner-stop');
let attempt, frame, loaded, token = 0;
let pending = Promise.resolve();

function measure(id, stage) {
  if (!id) return;
  pending = pending.then(async ()=>{
    if (localStorage.getItem('nexus-analytics-consent')!=='yes') return;
    const {session,api} = await import('/nexus-auth.mjs');
    if (!await session()) return;
    await api('/activity/partner-game',{method:'POST',keepalive:true,body:{
      id,provider:button.dataset.provider,game:button.dataset.game,stage,
    }});
  }).catch(()=>{});
}
function close(wasNavigation = false) {
  if (!frame) return;
  if (!loaded) measure(attempt,'early-exit');
  token++;
  frame.remove();
  frame = null;
  stop.hidden = true;
  button.hidden = false;
  if (!wasNavigation) {
    status.textContent = 'Reproductor cerrado.';
    button.focus();
  }
}
if (button) {
  button.addEventListener('click',()=>{
    if (frame) return;
    attempt = crypto.randomUUID?.();
    loaded = false;
    const generation = ++token;
    measure(attempt,'request');
    try {
      const history=JSON.parse(localStorage.getItem('nexus-history') || '[]');
      const key='partner-'+button.dataset.provider+'-'+button.dataset.game;
      localStorage.setItem('nexus-history',JSON.stringify([key,...(Array.isArray(history)?history:[]).filter(item=>item!==key)].slice(0,30)));
    } catch {}
    frame = document.createElement('iframe');
    frame.title = button.dataset.title;
    frame.referrerPolicy = 'origin';
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');
    frame.addEventListener('load',()=>{
      if (generation!==token) return;
      loaded = true;
      status.textContent = 'Reproductor abierto.';
      measure(attempt,'frame-load');
    },{once:true});
    frame.src = button.dataset.url;
    status.textContent = 'Abriendo el reproductor…';
    slot.append(frame);
    button.hidden = true;
    stop.hidden = false;
    stop.focus();
  });
  stop.addEventListener('click',()=>close());
  window.addEventListener('pagehide',()=>close(true));
}
