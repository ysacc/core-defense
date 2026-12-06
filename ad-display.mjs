const approvedHost='games.nexodistrito.lat';
const setting='nexus-display-consent';
const choice=document.querySelector('#display-consent');
const container=document.querySelector('[data-ad-slot="home-feed"]');

function consent() {
  return new Promise(resolve=>{
    if(typeof window.__tcfapi!=='function'){resolve(false);return;}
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
        finish(Boolean(tc.vendor?.consents?.[755] && tc.purpose?.consents?.[1]));
      }
    });
  });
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
  // Only the settings page needs to check status before consent is given.
  if(!choice && localStorage.getItem(setting)!=='yes')return;
  const response=await fetch('/api/ads/display',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!response.ok)return;
  const {placement}=await response.json();
  if(placement?.name!=='home-feed' || !/^ca-pub-[0-9]{16}$/.test(placement.publisher) ||
      !/^[0-9]{1,20}$/.test(placement.slot))return;
  if(choice){
    choice.closest('section').hidden=false;
    choice.checked=localStorage.getItem(setting)==='yes';
    choice.onchange=()=>localStorage.setItem(setting,choice.checked?'yes':'no');
    document.querySelector('#ads-status').textContent='El catálogo dispone de publicidad opcional.';
  }
  if(container && localStorage.getItem(setting)==='yes'){
    const client=await import('/nexus-auth.mjs');
    if(await client.session()&&(await client.api('/me')).ad_free)return;
    if(await consent())render(placement);
  }
}

init().catch(()=>{});
