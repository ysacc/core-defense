const promo = document.querySelector('#install-app');
const sidebarInstall = document.querySelector('#install');
const nativeInstall = document.querySelector('#install-native');
const guide = document.querySelector('#install-guide');
const summary = guide.querySelector('summary');
const standalone = window.matchMedia('(display-mode: standalone)');
let offer;
let installed = false;
let prompting = false;

function update() {
  const active = installed || standalone.matches || navigator.standalone === true;
  promo.hidden = active;
  sidebarInstall.hidden = active;
  nativeInstall.hidden = !offer || active;
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  offer = event;
  update();
});
window.addEventListener('appinstalled', () => {
  installed = true;
  offer = undefined;
  update();
});
standalone.addEventListener?.('change', update);

function openGuide() {
  guide.open = true;
  summary.focus();
}

async function install() {
  if (prompting) return;
  if (!offer) {
    openGuide();
    return;
  }

  const prompt = offer;
  offer = undefined;
  prompting = true;
  try {
    await prompt.prompt();
  } catch {
    openGuide();
  } finally {
    prompting = false;
    update();
    if (!promo.hidden && nativeInstall.hidden && document.activeElement === nativeInstall) summary.focus();
  }
}

sidebarInstall.addEventListener('click', () => {
  const menu = document.querySelector('#menu');
  if (menu.getAttribute('aria-expanded') === 'true') menu.click();
  install();
});
nativeInstall.addEventListener('click', install);
update();

if ('serviceWorker' in navigator) {
  const register = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  const schedule = () => window.requestIdleCallback ? window.requestIdleCallback(register, { timeout: 1800 }) : setTimeout(register, 250);
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
