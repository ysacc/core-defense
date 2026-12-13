const panel = document.getElementById('instalar');
const button = document.getElementById('district-install-button');
const guide = document.getElementById('district-install-guide');
const standalone = matchMedia('(display-mode: standalone)');
let offer;
let installed = false;

function update() {
  panel.hidden = installed || standalone.matches || navigator.standalone === true;
  button.hidden = !offer || panel.hidden;
}

if (location.hostname === 'nexodistrito.lat') {
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    offer = event;
    update();
  });
  addEventListener('appinstalled', () => {
    installed = true;
    offer = undefined;
    update();
  });
  standalone.addEventListener?.('change', update);

  button.addEventListener('click', async () => {
    if (!offer) return;
    const prompt = offer;
    offer = undefined;
    try {
      await prompt.prompt();
    } catch {
      guide.open = true;
    } finally {
      update();
      if (!panel.hidden && button.hidden) guide.querySelector('summary').focus();
    }
  });

  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/district-sw.js').catch(() => {});
}
update();
