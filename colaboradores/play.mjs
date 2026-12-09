const stage = document.querySelector('.partner-stage');
const workspace = document.querySelector('.partner-workspace');
const slot = document.querySelector('#partner-frame');
const status = document.querySelector('#partner-status');
const loadButton = document.querySelector('#partner-load');
const fullscreen = document.querySelector('#partner-fullscreen');
const nativeFullscreen = document.fullscreenEnabled && Boolean(workspace.requestFullscreen);
const {provider,game,title,url} = stage.dataset;
let attempt, frame, loaded;
let pending = Promise.resolve();

function measure(id, state) {
  if (!id) return;
  pending = pending.then(async () => {
    if (window.nexoConsent?.current()?.analytics !== true) return;
    const {session,api} = await import('/nexus-auth.mjs');
    if (!await session()) return;
    await api('/activity/partner-game',{method:'POST',keepalive:true,body:{
      id,provider,game,stage:state,
    }});
  }).catch(error=>console.error('Arcade Nexus: no se pudo registrar la actividad asociada.',error));
}

function openGame() {
  if (frame) return;
  attempt = crypto.randomUUID?.();
  loaded = false;
  const id = attempt;
  measure(id,'request');
  try {
    const stored = JSON.parse(localStorage.getItem('nexus-history') || '[]');
    const history = Array.isArray(stored) ? stored : [];
    const key = 'partner-'+provider+'-'+game;
    localStorage.setItem('nexus-history',JSON.stringify([key,...history.filter(item=>item!==key)].slice(0,30)));
  } catch {}
  const player = document.createElement('iframe');
  player.title = title;
  player.referrerPolicy = 'origin';
  player.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');
  player.addEventListener('load',()=>{
    if (frame!==player) return;
    loaded = true;
    status.hidden = true;
    measure(id,'frame-load');
  },{once:true});
  player.src = url;
  status.hidden = false;
  frame = player;
  slot.append(player);
}

function updateConsent() {
  const allowed = window.nexoConsent?.current()?.advertising === true;
  if (!allowed) {
    if (frame) {
      frame.remove();
      frame = undefined;
      attempt = undefined;
      loaded = false;
    }
    status.textContent = 'Este juego se carga desde un proveedor externo. Activa “Publicidad y contenido de terceros” en tus preferencias para continuar.';
    status.hidden = false;
    loadButton.hidden = false;
    return;
  }
  status.hidden = true;
  loadButton.hidden = true;
  openGame();
}

loadButton.addEventListener('click',()=>window.nexoConsent?.openSettings());
document.addEventListener('nexo:consent-change',updateConsent);
window.addEventListener('load',updateConsent,{once:true});

function updateFullscreen() {
  const expanded = document.fullscreenElement===workspace || workspace.classList.contains('partner-expanded');
  fullscreen.setAttribute('aria-pressed',String(expanded));
  fullscreen.textContent = expanded ? 'Salir de pantalla completa' : nativeFullscreen ? 'Pantalla completa' : 'Ampliar vista';
}

fullscreen.hidden = false;
fullscreen.onclick = async () => {
  if (workspace.classList.contains('partner-expanded')) workspace.classList.remove('partner-expanded');
  else if (document.fullscreenElement===workspace) await document.exitFullscreen();
  else if (nativeFullscreen) {
    try { await workspace.requestFullscreen(); }
    catch { workspace.classList.add('partner-expanded'); }
  } else workspace.classList.add('partner-expanded');
  updateFullscreen();
};
document.addEventListener('fullscreenchange',updateFullscreen);
window.addEventListener('pagehide',()=>{
  if (!loaded) measure(attempt,'early-exit');
  frame?.remove();
  frame = undefined;
});
window.addEventListener('pageshow',event=>{ if (event.persisted) updateConsent(); });
updateConsent();
updateFullscreen();
