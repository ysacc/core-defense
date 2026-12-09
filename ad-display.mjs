import { adsterraFrame, validAdsterraKey } from './adsterra.mjs';

const approvedHost='games.nexodistrito.lat';
const setting='nexus-display-consent';
const adsterraSetting='nexus-adsterra-consent';
const choice=document.querySelector('#display-consent');
const preferences=document.querySelector('#open-cookie-preferences');
const moduleSlot=document.querySelector('[data-ad-slot="module-display"]');
const container=moduleSlot ?? document.querySelector('[data-ad-slot="home-feed"]');
function contentWidth(element) {
  const css=getComputedStyle(element);
  return element.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
}

function consent(provider) {
  return new Promise(resolve=>{
    if(navigator.globalPrivacyControl===true){resolve(false);return;}
    if(typeof window.__tcfapi!=='function'){resolve(provider==='adsterra');return;}
    let done=false;
    let listener;
    const timeout=setTimeout(()=>finish(false),2000);
    function finish(value){
      if(done)return;
      done=true;
      clearTimeout(timeout);
      if(listener!==undefined)window.__tcfapi('removeEventListener',2,()=>{},listener);
      resolve(value);
    }
    window.__tcfapi('addEventListener',2,(tc,success)=>{
      listener=tc?.listenerId;
      if(done){
        if(listener!==undefined)window.__tcfapi('removeEventListener',2,()=>{},listener);
        return;
      }
      if(!success || !['tcloaded','useractioncomplete'].includes(tc?.eventStatus))return;
      if(tc.gdprApplies===false){finish(true);return;}
      if(tc.gdprApplies===true){
        if(provider==='adsterra'){finish(false);return;}
        finish(Boolean(tc.vendor?.consents?.[755] && tc.purpose?.consents?.[1]));
      }
    });
  });
}

function renderAdsterra(units) {
  container.hidden=false;
  const frame = adsterraFrame(units, contentWidth(container));
  container.hidden=true;
  if (!frame) return;
  const label = document.createElement('p');
  label.textContent = 'Publicidad';
  const failed = event => {
    if(event.source!==frame.contentWindow || event.data!=='nexus-adsterra-loader-error')return;
    container.hidden=true;
    frame.remove();
    window.removeEventListener('message',failed);
  };
  window.addEventListener('message',failed);
  setTimeout(()=>window.removeEventListener('message',failed),10000);
  container.replaceChildren(label, frame);
  container.hidden = false;
}

function render({publisher,slot}) {
  const label=document.createElement('p');
  label.textContent='Publicidad';
  const placement=document.createElement('ins');
  placement.className='adsbygoogle';
  placement.style.display='block';
  placement.dataset.adClient=publisher;
  placement.dataset.adSlot=slot;
  placement.dataset.adFormat='auto';
  placement.dataset.fullWidthResponsive='true';
  container.replaceChildren(label,placement);
  container.hidden=false;
  const loader=document.createElement('script');
  loader.async=true;
  loader.crossOrigin='anonymous';
  loader.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+publisher;
  loader.onload=()=>{
    try{(window.adsbygoogle ||= []).push({});}catch{container.hidden=true;}
  };
  loader.onerror=()=>{container.hidden=true;};
  document.head.append(loader);
}

async function init(){
  if(location.hostname!==approvedHost || (!choice&&!container))return;
  const response=await fetch('/api/ads/display',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!response.ok)return;
  const {placement}=await response.json();
  if(placement?.name!=='home-feed')return;
  const isAdsterra = placement.provider==='adsterra';
  if(isAdsterra ? !validAdsterraKey(placement.units?.compact) :
    !/^ca-pub-[0-9]{16}$/.test(placement.publisher) || !/^[0-9]{1,20}$/.test(placement.slot))return;
  if(moduleSlot && !isAdsterra)return;
  const preference = isAdsterra ? adsterraSetting : setting;
  let decision;
  try{decision=localStorage.getItem(preference);}catch{}
  let refreshId=0;
  async function refresh(){
    const id=++refreshId;
    if(!container)return;
    container.hidden=true;
    container.replaceChildren();
    if(decision!=='yes')return;
    if(!await consent(placement.provider) || id!==refreshId)return;
    const client=await import('/nexus-auth.mjs');
    if(await client.session() && (await client.api('/me')).ad_free)return;
    if(id!==refreshId)return;
    if(isAdsterra)renderAdsterra(placement.units);
    else render(placement);
  }

  if(choice){
    choice.closest('section').hidden=false;
    choice.checked=decision==='yes';
    choice.onchange=()=>save(choice.checked?'yes':'no');
    if(isAdsterra)document.querySelector('#adsterra-privacy').hidden=false;
  }
  if(container || preferences){
    const dialog=document.createElement('dialog');
    dialog.className='cookie-dialog';
    dialog.setAttribute('aria-labelledby','cookie-title');
    dialog.setAttribute('aria-describedby','cookie-description');
    dialog.innerHTML=`<form method="dialog">
      <h2 id="cookie-title">Tu privacidad en Arcade Nexus</h2>
      <p id="cookie-description">Usamos almacenamiento del navegador para guardar tus preferencias y partidas. Puedes permitir que nuestros socios publicitarios usen cookies o identificadores para mostrar y medir anuncios.</p>
      <a href="/privacidad/#preferencia-publicidad">Política de privacidad y preferencias</a>
      <div class="cookie-actions">
        <button type="submit" value="no" autofocus>Solo necesarias</button>
        <button type="submit" value="yes">Aceptar publicidad</button>
      </div>
    </form>`;
    document.body.append(dialog);
    function open(){
      dialog.returnValue='';
      dialog.showModal();
    }
    dialog.addEventListener('close',()=>{
      if(dialog.returnValue==='yes' || dialog.returnValue==='no')save(dialog.returnValue);
    });
    preferences?.addEventListener('click',open);
    if(container && decision===null && navigator.globalPrivacyControl!==true)open();
  }

  function save(value){
    decision=value;
    try{localStorage.setItem(preference,value);}catch{}
    if(choice)choice.checked=value==='yes';
    refresh().catch(()=>{});
  }
  await refresh();
}

init().catch(()=>{});
