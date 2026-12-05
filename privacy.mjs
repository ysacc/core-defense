export function analyticsId() {
  try {
    return localStorage.getItem('nexus-analytics-consent')==='yes' ? localStorage.getItem('nexus-visitor') : null;
  } catch { return null; }
}

let catalogViewId;

async function syncVisit() {
  let id=analyticsId();
  if(!id) {
    try {
      if(localStorage.getItem('nexus-analytics-consent')!=='yes' || !crypto.randomUUID)return;
      id=crypto.randomUUID();localStorage.setItem('nexus-visitor',id);
    } catch { return; }
  }
  const visit={id};
  if(location.pathname==='/' && crypto.randomUUID){
    catalogViewId ??= crypto.randomUUID();
    visit.catalogViewId=catalogViewId;
  }
  const res=await fetch('/api/activity/visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(visit)});
  if(!res.ok)return;
  const {session,api}=await import('/nexus-auth.mjs');
  if(await session())await api('/me/activity/conversion',{method:'POST',body:{id}});
}

const preference=document.querySelector('#analytics-consent');
if(preference){
  try { preference.checked=localStorage.getItem('nexus-analytics-consent')==='yes'; } catch {}
  preference.addEventListener('change',()=>{
    try {
      localStorage.setItem('nexus-analytics-consent',preference.checked?'yes':'no');
      if(preference.checked)syncVisit().catch(()=>{});
      else localStorage.removeItem('nexus-visitor');
    } catch {}
  });
}
if(analyticsId())syncVisit().catch(()=>{});
