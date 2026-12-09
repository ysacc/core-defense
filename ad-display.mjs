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

function report(state,reason) {
  if(!container)return;
  container.dataset.adState=state;
  if(reason)container.dataset.adReason=reason;
  else delete container.dataset.adReason;
  container.dispatchEvent(new CustomEvent('nexus:ad-status',{detail:{state,reason}}));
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
  if (!frame) {
    report('not-rendered','placement-too-small');
    return ()=>{};
  }
  const label = document.createElement('p');
  label.textContent = 'Publicidad';
  let responseTimer;
  const cleanup = ()=>{
    clearTimeout(responseTimer);
    window.removeEventListener('message',message);
  };
  const message = event => {
    if(event.source!==frame.contentWindow)return;
    if(event.data==='nexus-adsterra-loader-error'){
      cleanup();
      container.hidden=true;
      frame.remove();
      report('provider-script-error','adsterra-loader');
    }else if(event.data==='nexus-adsterra-loader-loaded'){
      cleanup();
      report('provider-script-loaded','fill-not-confirmed');
    }
  };
  window.addEventListener('message',message);
  responseTimer=setTimeout(()=>{
    cleanup();
    report('provider-response-unconfirmed','adsterra-no-response');
  },10000);
  container.replaceChildren(label, frame);
  container.hidden = false;
  report('provider-loading','adsterra');
  return cleanup;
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
  const observer=new MutationObserver(()=>{
    const status=placement.getAttribute('data-ad-status');
    if(status==='filled'){
      clearTimeout(responseTimer);
      report('provider-filled','adsense');
    }else if(status==='unfilled'){
      clearTimeout(responseTimer);
      observer.disconnect();
      container.hidden=true;
      report('provider-unfilled','adsense');
    }
  });
  let responseTimer=setTimeout(()=>{
    observer.disconnect();
    report('provider-response-unconfirmed','adsense-no-status');
  },10000);
  observer.observe(placement,{attributes:true,attributeFilter:['data-ad-status']});
  const loader=document.createElement('script');
  loader.async=true;
  loader.crossOrigin='anonymous';
  loader.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+publisher;
  loader.onload=()=>{
    try{(window.adsbygoogle ||= []).push({});}
    catch{
      clearTimeout(responseTimer);
      observer.disconnect();
      container.hidden=true;
      report('provider-request-error','adsense-push');
    }
  };
  loader.onerror=()=>{
    clearTimeout(responseTimer);
    observer.disconnect();
    container.hidden=true;
    report('provider-script-error','adsense-loader');
  };
  document.head.append(loader);
  report('provider-loading','adsense');
  return ()=>{
    clearTimeout(responseTimer);
    observer.disconnect();
  };
}

async function init(){
  if(location.hostname!==approvedHost || (!choice&&!container))return;
  let response;
  try{
    response=await fetch('/api/ads/display',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  }catch(error){
    report('configuration-error',error.name==='TimeoutError'?'timeout':'network');
    return;
  }
  if(!response.ok){
    report('configuration-error',`http-${response.status}`);
    return;
  }
  let payload;
  try{payload=await response.json();}
  catch{
    report('configuration-error','invalid-json');
    return;
  }
  const {placement}=payload;
  if(!placement){
    report('placement-unavailable','not-configured');
    return;
  }
  if(placement.name!=='home-feed'){
    report('placement-unavailable','unsupported-placement');
    return;
  }
  const isAdsterra = placement.provider==='adsterra';
  if(isAdsterra ? !validAdsterraKey(placement.units?.compact) :
    !/^ca-pub-[0-9]{16}$/.test(placement.publisher) || !/^[0-9]{1,20}$/.test(placement.slot)){
    report('placement-unavailable','invalid-configuration');
    return;
  }
  if(moduleSlot && !isAdsterra){
    report('placement-unavailable','unsupported-slot');
    return;
  }
  const preference = isAdsterra ? adsterraSetting : setting;
  let decision=null;
  try{
    const saved=localStorage.getItem(preference);
    if(saved==='yes' || saved==='no')decision=saved;
  }catch{
    report('preference-error','storage-read');
  }
  let refreshId=0;
  let cleanupProvider=()=>{};
  async function refresh(){
    const id=++refreshId;
    if(!container)return;
    cleanupProvider();
    cleanupProvider=()=>{};
    container.hidden=true;
    container.replaceChildren();
    if(decision!=='yes'){
      report(decision==='no'?'consent-denied':'consent-required');
      return;
    }
    let consented;
    try{consented=await consent(placement.provider);}
    catch{
      report('consent-error','consent-check');
      return;
    }
    if(!consented){
      report('consent-denied',navigator.globalPrivacyControl===true?'global-privacy-control':'provider-consent');
      return;
    }
    if(id!==refreshId)return;
    let client;
    try{
      client=await import('/nexus-auth.mjs');
      if(await client.session() && (await client.api('/me')).ad_free){
        report('adfree-excluded');
        return;
      }
    }catch{
      report('account-check-error','adfree-check');
      return;
    }
    if(id!==refreshId)return;
    cleanupProvider=isAdsterra?renderAdsterra(placement.units):render(placement);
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
    try{localStorage.setItem(preference,value);}
    catch{
      container?.dispatchEvent(new CustomEvent('nexus:ad-status',{detail:{state:'preference-error',reason:'storage-write'}}));
    }
    if(choice)choice.checked=value==='yes';
    refresh().catch(()=>report('render-error','unexpected'));
  }
  await refresh().catch(()=>report('render-error','unexpected'));
}

init().catch(()=>{
  if(location.hostname===approvedHost)report('initialization-error','unexpected');
});
