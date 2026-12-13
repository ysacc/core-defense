const button = document.getElementById('open-widgetbot');
const status = document.getElementById('widgetbot-status');
let widget;

function loadCrate() {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/@widgetbot/crate@3';
    script.async=true;

    const timeout=setTimeout(failed,10_000);
    function failed() {
      clearTimeout(timeout);
      script.remove();
      reject(new Error('WidgetBot no disponible'));
    }
    script.addEventListener('load',()=>{
      clearTimeout(timeout);
      resolve();
    },{once:true});
    script.addEventListener('error',failed,{once:true});
    document.head.append(script);
  });
}

button.hidden=false;
button.addEventListener('click',async()=>{
  button.disabled=true;
  status.textContent='Abriendo WidgetBot…';
  try {
    if (!widget) {
      if (!window.Crate) await loadCrate();
      widget=new window.Crate({server:'625524813972111361',location:['bottom','left']});
    }
    widget.toggle(true);
    status.textContent='';
  } catch {
    status.textContent='No se pudo abrir el chat aquí. Usa la invitación para continuar en Discord.';
  } finally {
    button.disabled=false;
  }
});
