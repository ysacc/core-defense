import { adsterraFrame, validAdsterraKey } from './adsterra.mjs';

const approvedHost='games.nexodistrito.lat';
const setting='nexus-display-consent';
const adsterraSetting='nexus-adsterra-consent';
const choice=document.querySelector('#display-consent');
const moduleSlot=document.querySelector('[data-ad-slot="module-display"]');
const container=moduleSlot ?? document.querySelector('[data-ad-slot="home-feed"]');
function contentWidth(element) {
  const css=getComputedStyle(element);
  return element.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
}

function consent(provider) {
  return new Promise(resolve=>{
    if(provider==='adsterra' && navigator.globalPrivacyControl===true){resolve(false);return;}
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
  if(choice){
    choice.closest('section').hidden=false;
    if(isAdsterra){
      choice.parentElement.lastChild.textContent=' Permitir anuncios opcionales de Adsterra en el catálogo';
      document.querySelector('#adsterra-privacy').hidden=false;
    }
    choice.checked=localStorage.getItem(preference)==='yes';
    choice.onchange=()=>localStorage.setItem(preference,choice.checked?'yes':'no');
  }
  if(container && isAdsterra && localStorage.getItem(preference)===null && navigator.globalPrivacyControl!==true){
    const link=document.createElement('a');
    link.href='/privacidad/#preferencia-publicidad';
    link.textContent='Configurar publicidad opcional';
    container.replaceChildren(link);
    container.hidden=false;
  }
  if(container && localStorage.getItem(preference)==='yes'){
    const client=await import('/nexus-auth.mjs');
    if(await client.session()&&(await client.api('/me')).ad_free)return;
    if(await consent(placement.provider)){
      if(isAdsterra)renderAdsterra(placement.units);
      else render(placement);
    }
  }
}

init().catch(()=>{});
