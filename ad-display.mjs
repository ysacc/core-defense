import { adsterraFrame, validAdsterraKey } from './adsterra.mjs';
import { createSponsorController, isGamesSponsor, loadDirectConfig, checkGuestEligibility } from './sponsor-links.mjs';
import { createPopunderController } from './popunder.mjs';

const approvedHost='games.nexodistrito.lat';
const moduleSlot=document.querySelector('[data-ad-slot="module-display"]');
const container=moduleSlot ?? document.querySelector('[data-ad-slot="home-feed"]');
let directConfig=null;
const updateSponsor = createSponsorController(isGamesSponsor(location.origin,location.pathname)
  ? document.querySelector('[data-nexo-sponsored]') : null,{config:()=>directConfig});
// The approved provider owns the Popunder interaction. Game links remain normal links.
const popunder = createPopunderController({
  origin:location.origin, pathname:location.pathname, topLevel:window.top===window.self,
  document, reload:()=>location.reload(), random:Math.random
});
let popunderRefresh=0;
async function refreshPopunder(){
  const id=++popunderRefresh;
  const permitted=()=>window.nexoConsent?.current?.()?.advertising===true && navigator.globalPrivacyControl!==true;
  if(window.top!==window.self || !isGamesSponsor(location.origin,location.pathname) || !permitted()){
    popunder.revoke();
    return;
  }
  const [settings,guest,providerConsent]=await Promise.all([
    loadDirectConfig(),checkGuestEligibility(),consent('popunder').catch(()=>false)
  ]);
  if(id!==popunderRefresh)return;
  const active=popunder.sync({permitted:permitted() && providerConsent,guest,settings});
  if(active)updateSponsor(false); // Avoid a second direct-link tab on sponsored CTA clicks.
}
document.addEventListener('nexo:consent-change',()=>void refreshPopunder());
window.addEventListener('pageshow',()=>void refreshPopunder());
window.addEventListener('focus',()=>void refreshPopunder());
void refreshPopunder();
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
    if(typeof window.__tcfapi!=='function'){resolve(provider==='adsterra'||provider==='popunder');return;}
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
        if(provider==='adsterra'||provider==='popunder'){finish(false);return;}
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
  let cleanupFallback = ()=>{};
  const cleanup = ()=>{
    clearTimeout(responseTimer);
    window.removeEventListener('message',message);
  };
  const fail = (state,reason)=>{
    cleanup();
    container.hidden=true;
    frame.remove();
    report(state,reason);
    if(Number(frame.width)===468)cleanupFallback=renderAdsterra({...units,wide:null});
  };
  const message = event => {
    if(event.source!==frame.contentWindow)return;
    if(event.data==='nexus-adsterra-loader-error'){
      fail('provider-script-error','adsterra-loader');
    }else if(event.data==='nexus-adsterra-loader-loaded'){
      report('provider-script-loaded','fill-not-confirmed');
    }else if(event.data==='nexus-adsterra-frame-mounted'){
      cleanup();
      report('provider-frame-mounted','fill-not-confirmed');
    }else if(event.data==='nexus-adsterra-no-banner-frame'){
      fail('provider-banner-missing','adsterra-no-frame');
    }
  };
  window.addEventListener('message',message);
  responseTimer=setTimeout(()=>{
    fail('provider-response-unconfirmed','adsterra-no-response');
  },10000);
  container.replaceChildren(label, frame);
  container.hidden = false;
  report('provider-loading','adsterra');
  return ()=>{cleanup();cleanupFallback();};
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
  let active=true;
  loader.async=true;
  loader.crossOrigin='anonymous';
  loader.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+publisher;
  loader.onload=()=>{
    if(!active)return;
    try{(window.adsbygoogle ||= []).push({});}
    catch{
      active=false;
      clearTimeout(responseTimer);
      observer.disconnect();
      container.hidden=true;
      report('provider-request-error','adsense-push');
    }
  };
  loader.onerror=()=>{
    if(!active)return;
    active=false;
    clearTimeout(responseTimer);
    observer.disconnect();
    container.hidden=true;
    report('provider-script-error','adsense-loader');
  };
  document.head.append(loader);
  report('provider-loading','adsense');
  return ()=>{
    active=false;
    clearTimeout(responseTimer);
    observer.disconnect();
    loader.onload=null;
    loader.onerror=null;
    loader.remove();
  };
}

async function init(){
  if(location.hostname!==approvedHost || !container || window.top!==window.self)return;
  const eligibility = (async () => {
    const client = await import('/nexus-auth.mjs');
    return !(await client.session() && (await client.api('/me')).ad_free);
  })().catch(()=>null);
  void eligibility.then(eligible=>{
    for(const promotion of document.querySelectorAll('.game-page-promotion')){
      promotion.hidden=eligible!==true;
    }
  });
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
  const savedConsent=window.nexoConsent?.current();
  let decision=typeof savedConsent?.advertising==='boolean'
    ? savedConsent.advertising?'yes':'no'
    : null;
  let refreshId=0;
  let cleanupProvider=()=>{};
  let refreshCurrent=()=>{};
  document.addEventListener('nexo:consent-change',event=>{
    const advertising=event.detail?.advertising;
    if(typeof advertising!=='boolean')return;
    const next=advertising?'yes':'no';
    if(next===decision)return;
    decision=next;
    refreshCurrent();
  });
  async function refresh(){
    const id=++refreshId;
    if(!container)return;
    cleanupProvider();
    updateSponsor(false);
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
    const eligible=await eligibility;
    if(id!==refreshId)return;
    if(eligible!==true){
      report(eligible===false?'adfree-excluded':'account-check-error','adfree-check');
      return;
    }
    directConfig=await loadDirectConfig();
    if(id!==refreshId)return;
    updateSponsor(!popunder.active());
    cleanupProvider=isAdsterra?renderAdsterra(placement.units):render(placement);
  }

  refreshCurrent=()=>{void refresh().catch(()=>report('render-error','unexpected'));};
  await refresh().catch(()=>report('render-error','unexpected'));
}

init().catch(()=>{
  if(location.hostname===approvedHost)report('initialization-error','unexpected');
});
