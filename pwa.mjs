const install = document.querySelector('#install');
let offer;
window.addEventListener('beforeinstallprompt', event => {
  if (!install) return;
  event.preventDefault();
  offer = event;
  install.hidden = false;
});
if (install) install.onclick = async () => {
  if (!offer) return;
  await offer.prompt();
  offer = undefined;
  install.hidden = true;
};
if ('serviceWorker' in navigator) {
  const register = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  const schedule = () => window.requestIdleCallback ? window.requestIdleCallback(register, { timeout: 1800 }) : setTimeout(register, 250);
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
