const panel = document.getElementById('instalar');
const button = document.getElementById('district-install-button');
const guide = document.getElementById('district-install-guide');
const showGuide = () => { if (!guide.open) guide.showModal(); };
document.getElementById('district-guide-button').addEventListener('click', showGuide);
const standalone = matchMedia('(display-mode: standalone)');
let offer;
let installed = false;
let prompting = false;

function update() {
  panel.hidden = installed || standalone.matches || navigator.standalone === true;
  document.body.classList.toggle('nexo-app-installed',panel.hidden);
  button.disabled = prompting;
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
    if (prompting) return;
    if (!offer) {
      showGuide();
      return;
    }
    const prompt = offer;
    offer = undefined;
    prompting = true;
    update();
    try {
      await prompt.prompt();
    } catch {
      showGuide();
    } finally {
      prompting = false;
      update();
    }
  });

  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/district-sw.js').catch(() => {});
}
update();
