const origin = 'https://nexodistrito.lat';
const id = 'GTM-T5SSLH97';
const key = 'nexodistrito-analytics-consent';
const preference = document.querySelector('#district-analytics');

if (location.origin === origin && location.pathname === '/' && preference) {
  window.dataLayer ??= [];
  function tag() { window.dataLayer.push(arguments); }
  function readPreference() {
    try { return localStorage.getItem(key) === 'yes'; }
    catch { return false; }
  }
  function consentState(accepted) {
    return {
      analytics_storage: accepted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    };
  }
  function sync() {
    preference.checked = readPreference();
    tag('consent', 'update', consentState(preference.checked));
  }

  preference.checked = readPreference();
  tag('consent', 'default', consentState(preference.checked));
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  document.head.append(script);

  preference.closest('label').hidden = false;
  preference.addEventListener('change', () => {
    try { localStorage.setItem(key, preference.checked ? 'yes' : 'no'); } catch {}
    sync();
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) sync(); });
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
}
