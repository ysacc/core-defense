const origin = 'https://nexodistrito.lat';
const id = 'GTM-T5SSLH97';
const key = 'nexodistrito-analytics-consent';
const preference = document.querySelector('#district-analytics');

if (location.origin === origin && location.pathname === '/' && preference) {
  let loaded = false;
  function consentState(analytics) {
    return {
      analytics_storage: analytics,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    };
  }
  function tag() { window.dataLayer.push(arguments); }
  function sync() {
    try { preference.checked = localStorage.getItem(key) === 'yes'; }
    catch { preference.checked = false; }
    if (!preference.checked) {
      if (loaded) {
        tag('consent', 'update', consentState('denied'));
        location.reload();
      }
      return;
    }
    if (loaded) return;
    loaded = true;
    window.dataLayer ??= [];
    tag('consent', 'default', consentState('granted'));
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.append(script);
  }
  preference.closest('label').hidden = false;
  preference.addEventListener('change', () => {
    try { localStorage.setItem(key, preference.checked ? 'yes' : 'no'); } catch {}
    sync();
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) sync(); });
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  sync();
}
