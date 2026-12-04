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
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
