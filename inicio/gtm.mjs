const origin = 'https://nexodistrito.lat';
const id = 'GTM-T5SSLH97';
const key = 'nexodistrito-analytics-consent';
const settings = document.querySelector('#district-cookie-settings');
const dialog = document.querySelector('#district-cookie-dialog');

if (location.origin === origin && location.pathname === '/' && settings && dialog) {
  window.dataLayer ??= [];
  function tag() { window.dataLayer.push(arguments); }
  function readPreference() {
    try { return localStorage.getItem(key); }
    catch { return null; }
  }
  function consentState(accepted) {
    return {
      analytics_storage: accepted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    };
  }
  let decision = readPreference();
  function sync() { tag('consent', 'update', consentState(decision === 'yes')); }

  tag('consent', 'default', consentState(decision === 'yes'));
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  document.head.append(script);

  function openSettings() {
    dialog.returnValue = '';
    if (!dialog.open) dialog.showModal();
  }
  settings.hidden = false;
  settings.addEventListener('click', openSettings);
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'yes' && dialog.returnValue !== 'no') return;
    decision = dialog.returnValue;
    try { localStorage.setItem(key, decision); } catch {}
    sync();
  });
  if (decision === null) openSettings();
  function restore() { decision = readPreference(); sync(); }
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) restore(); });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
}
