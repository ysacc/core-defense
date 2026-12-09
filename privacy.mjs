function analyticsId() {
  if (window.nexoConsent?.current()?.analytics !== true) return null;
  try { return localStorage.getItem('nexus-visitor'); }
  catch (error) {
    console.warn('Arcade Nexus: no se pudo leer el identificador de analítica.',error);
    return null;
  }
}

let catalogViewId;
let visitRecorded=false;
let visitRequest=null;

async function syncVisit() {
  if (visitRecorded) return;
  if (visitRequest) return visitRequest;
  visitRequest=(async()=>{
    let id=analyticsId();
    if(!id) {
      if(window.nexoConsent?.current()?.analytics !== true || !crypto.randomUUID)return;
      try {
        id=crypto.randomUUID();
        localStorage.setItem('nexus-visitor',id);
      } catch (error) {
        console.warn('Arcade Nexus: no se pudo guardar el identificador de analítica.',error);
        return;
      }
    }
    const visit={id};
    if(location.pathname==='/' && crypto.randomUUID) {
      catalogViewId ??= crypto.randomUUID();
      visit.catalogViewId=catalogViewId;
    }
    const response=await fetch('/api/activity/visit',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(visit),
    });
    if(!response.ok)throw new Error(`Registro de visita fallido (${response.status}).`);
    visitRecorded=true;
    const {session,api}=await import('/nexus-auth.mjs');
    if(await session())await api('/me/activity/conversion',{method:'POST',body:{id}});
  })();
  try { await visitRequest; }
  finally { visitRequest=null; }
}

function revokeAnalytics() {
  try {
    localStorage.removeItem('nexus-analytics-consent');
    localStorage.removeItem('nexus-visitor');
  } catch (error) {
    console.warn('Arcade Nexus: no se pudieron borrar datos de analítica.',error);
  }
}

try { localStorage.removeItem('nexus-analytics-consent'); }
catch (error) {
  console.warn('Arcade Nexus: no se pudo borrar la preferencia anterior.',error);
}

if(window.nexoConsent?.current()?.analytics === true) {
  syncVisit().catch(error=>console.error('Arcade Nexus: no se pudo registrar la visita consentida.',error));
} else {
  revokeAnalytics();
}

document.addEventListener('nexo:consent-change',event=>{
  if(event.detail?.analytics === true) {
    syncVisit().catch(error=>console.error('Arcade Nexus: no se pudo registrar la visita consentida.',error));
  } else if(event.detail?.analytics === false) {
    revokeAnalytics();
  }
});
