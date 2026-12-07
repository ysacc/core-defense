const panel=document.querySelector('.sidebar-radio');
const audio=panel.querySelector('audio');
const toggle=panel.querySelector('.radio-toggle');
const volume=panel.querySelector('.radio-volume');
const range=volume.querySelector('input');
const status=panel.querySelector('.radio-status');

if(audio.canPlayType('audio/ogg; codecs="opus"')){
  toggle.hidden=false;
  volume.hidden=false;
  audio.volume=Number(range.value)/100;
  range.addEventListener('input',()=>{audio.volume=Number(range.value)/100;});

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
    pauseLabel();
    status.textContent='La radio no respondió. Prueba abrir la emisora.';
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
      pauseLabel();
      status.textContent='No se pudo reproducir. Prueba abrir la emisora.';
    }
  });
}
