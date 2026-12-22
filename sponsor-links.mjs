export const MONETAG_DIRECT = 'https://uplcm.com/4/12544402';
export const ADSTERRA_DIRECT = 'https://araplhn.org/4/3658eebb52716bc6d4ec9a9966de9923';
export const SPONSOR_INTERVAL = 15 * 60 * 1000;
export const SPONSOR_KEY = 'nexo-sponsored-last-click-v1';

export function chooseSponsor(adsterra = ADSTERRA_DIRECT, now = Date.now()) {
  return Math.floor(now / SPONSOR_INTERVAL) % 2 === 0
    ? {name:'Monetag',href:MONETAG_DIRECT}
    : {name:'Adsterra',href:adsterra};
}
export function inSponsorCooldown(lastClick, now = Date.now()) {
  const value = Number(lastClick);
  return Number.isFinite(value) && value > 0 && now >= value && now - value < SPONSOR_INTERVAL;
}
// One stable, clearly labelled offer per page; normal navigation is never intercepted.
export function createSponsorController(section, {
  now = Date.now, storage = () => window.localStorage, schedule = callback => window.setTimeout(callback, 0),
  adsterra = ADSTERRA_DIRECT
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
    active = permitted === true;
    if (!active) { hide(); return; }
    let lastClick = localClick;
    try { lastClick = Math.max(lastClick, Number(storage().getItem(SPONSOR_KEY)) || 0); }
    catch { /* In private browsing, the current-page cap still applies. */ }
    if (inSponsorCooldown(lastClick, now())) { hide(); return; }
    selected ??= chooseSponsor(adsterra, now());
    network.textContent = selected.name;
    link.href = selected.href;
    section.hidden = false;
  }
  function rememberClick(event) {
    if (!active || !event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
    localClick = now();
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
  const sync = createSponsorController(document.querySelector('[data-nexo-sponsored]'));
  const update = () => sync(window.nexoConsent?.current?.()?.advertising === true && navigator.globalPrivacyControl !== true);
  document.addEventListener('nexo:consent-change', update);
  window.addEventListener('pageshow', update);
  window.addEventListener('focus', update);
  update();
}
