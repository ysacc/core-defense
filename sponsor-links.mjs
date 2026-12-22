export const MONETAG_DIRECT = 'https://uplcm.com/4/12544402';
export const ADSTERRA_DIRECT = 'https://araplhn.org/4/3658eebb52716bc6d4ec9a9966de9923';
export const SPONSOR_INTERVAL = 15 * 60 * 1000;
export const SPONSOR_KEY = 'nexo-sponsored-last-click-v1';

export function chooseSponsor(adsterra = ADSTERRA_DIRECT, now = Date.now()) {
  return Math.floor(now / SPONSOR_INTERVAL) % 2 === 0
    ? {name:'Monetag',href:MONETAG_DIRECT}
    : {name:'Adsterra',href:adsterra};
}
export function inSponsorCooldown(lastClick, now = Date.now(), interval=SPONSOR_INTERVAL) {
  const value = Number(lastClick);
  return Number.isFinite(value) && value > 0 && now >= value && now - value < interval;
}
// One stable, clearly labelled offer per page; normal navigation is never intercepted.
export function createSponsorController(section, {
  now = Date.now, storage = () => window.localStorage, schedule = callback => window.setTimeout(callback, 0),
  adsterra = ADSTERRA_DIRECT, config = () => ({enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:15}), random = Math.random
} = {}) {
  if (!section) return () => {};
  const link = section.querySelector('[data-sponsored-link]');
  const network = section.querySelector('[data-sponsored-network]');
  if (!link || !network) return () => {};
  let active = false;
  let selected = null;
  let localClick = 0;
  function hide() {
    section.hidden = true;
    link.removeAttribute('href');
  }
  function sync(permitted) {
    const settings=validDirectConfig(config());
    active = permitted === true && settings?.enabled===true;
    if (!active) { hide(); return; }
    let lastClick = Math.max(localClick,sharedLastSponsorClick());
    try { lastClick = Math.max(lastClick, Number(storage().getItem(SPONSOR_KEY)) || 0); }
    catch { /* In private browsing, the current-page cap still applies. */ }
    if (inSponsorCooldown(lastClick, now(),settings.cooldownMinutes*60000)) { hide(); return; }
    selected ??= random()*100<settings.monetagWeight ? {name:"Monetag",href:MONETAG_DIRECT} : {name:"Adsterra",href:adsterra};
    network.textContent = selected.name;
    link.href = selected.href;
    section.hidden = false;
  }
  function rememberClick(event) {
    if (!active || !event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
    localClick = now();
    rememberSharedSponsorClick(localClick);
    try { storage().setItem(SPONSOR_KEY, String(localClick)); } catch { /* optional storage */ }
    // Let the anchor's native navigation complete; do not open a window ourselves.
    schedule(() => sync(active));
  }
  link.addEventListener('click', rememberClick);
  link.addEventListener('auxclick', rememberClick);
  return sync;
}
export function isPortalSponsor(origin, pathname) {
  return origin === 'https://nexodistrito.lat' && pathname === '/';
}
export function isGamesSponsor(origin, pathname) {
  return origin === 'https://games.nexodistrito.lat' && pathname === '/';
}
if (typeof window !== 'undefined' && isPortalSponsor(location.origin, location.pathname)) {
  let settings=null, guest=false;
  const sync = createSponsorController(document.querySelector('[data-nexo-sponsored]'),{config:()=>settings});
  const update = () => sync(guest && window.nexoConsent?.current?.()?.advertising === true && navigator.globalPrivacyControl !== true);
  Promise.all([loadDirectConfig(),checkGuestEligibility()]).then(([value,eligible])=>{settings=value;guest=eligible;update();});
  document.addEventListener('nexo:consent-change', update);
  window.addEventListener('pageshow', update);
  window.addEventListener('focus', update);
  update();
}

// Deliberate same-tab content navigation may open one clearly disclosed sponsor.
export function launchContentSponsor(event, {eligible, last, now=Date.now(), random=Math.random, adsterra, open, remember, config={enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:15}}) {
  if (!validDirectConfig(config)?.enabled || !eligible || !event.isTrusted || event.defaultPrevented || event.button!==0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || inSponsorCooldown(last,now,config.cooldownMinutes*60000)) return false;
  const href=random()*100<config.monetagWeight ? MONETAG_DIRECT : adsterra;
  if(!href)return false;
  remember(now); // one attempt; preserve normal navigation even if popup is blocked
  try { open(href,'_blank','noopener,noreferrer'); } catch {}
  return true;
}

export function validDirectConfig(value){
  return value && typeof value.enabled==='boolean' && Number.isInteger(value.monetagWeight) &&
    Number.isInteger(value.adsterraWeight) && value.monetagWeight>=0 && value.adsterraWeight>=0 &&
    value.monetagWeight+value.adsterraWeight===100 && Number.isInteger(value.cooldownMinutes) &&
    value.cooldownMinutes>=0 && value.cooldownMinutes<=1440 ? value : null;
}
export async function loadDirectConfig(){
  try{
    const response=await fetch('https://games.nexodistrito.lat/api/ads/direct-selection-config',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(5000)});
    return response.ok ? validDirectConfig(await response.json()) : null;
  }catch{return null;}
}
export async function checkGuestEligibility(){
  try{
    const response=await fetch('https://nexodistrito.lat/identity/ecosystem-session/',{cache:'no-store',credentials:'include',signal:AbortSignal.timeout(8000)});
    return response.ok && (await response.json()).signedIn===false;
  }catch{return false;}
}

export function sharedLastSponsorClick(){
  try{return Number(document.cookie.match(/(?:^|;\s*)nexo_sponsored_last_click_v1=(\d+)(?:;|$)/)?.[1])||0;}catch{return 0;}
}
export function rememberSharedSponsorClick(time){
  try{document.cookie='nexo_sponsored_last_click_v1='+time+'; Domain=nexodistrito.lat; Path=/; Secure; SameSite=Lax; Max-Age=86400';}catch{}
}
