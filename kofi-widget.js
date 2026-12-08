(() => {
  if (document.getElementById('kofi-overlay-script')) return;

  const script = document.createElement('script');
  script.id = 'kofi-overlay-script';
  script.src = 'https://storage.ko-fi.com/cdn/scripts/overlay-widget.js';
  script.async = true;
  script.addEventListener('load', () => {
    window.kofiWidgetOverlay?.draw('shamigameplays', {
      type: 'floating-chat',
      'floating-chat.donateButton.text': 'Apóyame en Ko-fi',
      'floating-chat.donateButton.background-color': '#794bc4',
      'floating-chat.donateButton.text-color': '#fff'
    });
  }, { once: true });
  document.head.append(script);
})();
