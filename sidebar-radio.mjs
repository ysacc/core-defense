const panel=document.querySelector('.sidebar-radio');
const audio=panel.querySelector('audio');
const toggle=panel.querySelector('.radio-toggle');
const volume=panel.querySelector('.radio-volume');
const range=volume.querySelector('input');
const status=panel.querySelector('.radio-status');
const volumePreference='nexus-radio-volume';
try {
  const saved=localStorage.getItem(volumePreference);
  if(saved!==null && /^\d{1,3}$/.test(saved) && Number(saved)<=100)range.value=saved;
} catch {}

if(audio.canPlayType('audio/ogg; codecs="opus"')){
  toggle.hidden=false;
  panel.querySelector('.radio-volume-settings').hidden=false;
  audio.volume=Number(range.value)/100;
  range.addEventListener('input',()=>{
    audio.volume=Number(range.value)/100;
    try { localStorage.setItem(volumePreference,range.value); } catch {}
  });

  function pauseLabel(){
    toggle.textContent='Escuchar';
  }

  audio.addEventListener('playing',()=>{
    toggle.textContent='Pausar';
    status.textContent='Escuchando en directo';
  });
  audio.addEventListener('waiting',()=>{if(!audio.paused)status.textContent='Conectando…';});
  audio.addEventListener('pause',()=>{
    pauseLabel();
    status.textContent='';
  });
  audio.addEventListener('error',()=>{
    toggle.textContent='Reintentar';
    status.textContent='La radio no respondió.';
  });

  toggle.addEventListener('click',async()=>{
    if(!audio.paused){
      audio.pause();
      return;
    }
    if(!audio.hasAttribute('src') || audio.error)audio.src='https://listen.moe/stream';
    toggle.textContent='Pausar';
    status.textContent='Conectando…';
    try { await audio.play(); }
    catch(error){
      if(error.name==='AbortError')return;
      toggle.textContent='Reintentar';
      status.textContent='No se pudo reproducir la radio.';
    }
  });
}
