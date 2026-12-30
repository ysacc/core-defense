const viewId=crypto.randomUUID();
const impressions=new Set(), pending=new Map();
const permitted=()=>window.nexoConsent?.current?.()?.analytics===true && navigator.globalPrivacyControl!==true;
export function recordPromotion(game,placement,event){
  if(!permitted())return;
  const key=game+':'+placement;
  if(event==='impression' && impressions.has(key))return;
  if(event==='click' && !impressions.has(key))return;
  const request=()=>fetch('/api/roblox/events',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({viewId,game,placement,event}),keepalive:true}).then(response=>{if(!response.ok)throw Error();}).catch(()=>{if(event==='impression')impressions.delete(key);});
  if(event==='impression'){impressions.add(key);pending.set(key,request());}
  else (pending.get(key)||Promise.resolve()).then(request);
}
const observed=new WeakMap();
export function observePromotion(element,game,placement){
  observed.get(element)?.();
  let timer,visible=false;
  const clear=()=>{clearTimeout(timer);timer=null;};
  const check=()=>{
    clear();
    if(visible && document.visibilityState==='visible' && permitted())timer=setTimeout(()=>recordPromotion(game,placement,'impression'),1000);
  };
  const observer=new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>=.5;check();},{threshold:[0,.5]});
  observer.observe(element);
  document.addEventListener('visibilitychange',check);
  document.addEventListener('nexo:consent-change',check);
  observed.set(element,()=>{clear();observer.disconnect();document.removeEventListener('visibilitychange',check);document.removeEventListener('nexo:consent-change',check);});
}

