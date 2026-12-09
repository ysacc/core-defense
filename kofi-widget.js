(() => {
  if (document.getElementById('kofi-overlay-script')) return;

  const HOST_CSS = `
    body .floatingchat-container-wrap,
    body .floatingchat-container-wrap-mobi {
      position: fixed;
      right: 16px;
      bottom: 16px;
      left: auto;
      width: var(--kofi-widget-width, 224px);
      max-width: calc(100vw - 24px);
      height: 58px;
      margin: 0;
    }
    body .floatingchat-container,
    body .floatingchat-container-mobi {
      position: static;
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      background: transparent;
      color-scheme: var(--kofi-color-scheme, dark) !important;
    }
    body .floating-chat-kofi-popup-iframe,
    body .floating-chat-kofi-popup-iframe-mobi {
      right: 16px;
      left: auto;
      bottom: 78px;
      max-width: calc(100vw - 24px) !important;
      max-height: calc(100dvh - 90px) !important;
    }
    @media (min-width: 768px) {
      body .floatingchat-container-wrap { display: block; }
      body .floatingchat-container-wrap-mobi { display: none; }
    }
    @media (max-width: 767px) {
      body .floatingchat-container-wrap { display: none; }
      body .floatingchat-container-wrap-mobi {
        display: block;
        right: 12px;
        bottom: 12px;
        height: 56px;
      }
      body .floating-chat-kofi-popup-iframe,
      body .floating-chat-kofi-popup-iframe-mobi {
        right: 12px;
        bottom: 72px;
        max-height: calc(100dvh - 84px) !important;
      }
    }
  `;

  const IFRAME_CSS = `
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent;
    }
    body {
      position: static !important;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding: 4px 10px 10px;
      box-sizing: border-box;
    }
    .floatingchat-donate-button {
      height: 42px !important;
      padding: 0 16px 0 12px !important;
      gap: 8px;
      border-radius: 999px !important;
      background: linear-gradient(135deg, #7c4dff 0%, #5b32b4 100%) !important;
      border: 1px solid rgba(223, 202, 255, 0.36);
      box-shadow: 0 6px 18px rgba(10, 6, 24, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.22);
      font-family: 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      letter-spacing: 0.01em;
      line-height: 1;
      white-space: nowrap;
      box-sizing: border-box;
      transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease, border-color 0.18s ease;
    }
    .floatingchat-donate-button:hover {
      transform: translateY(-1px);
      filter: brightness(1.08);
      border-color: rgba(201, 255, 104, 0.6);
      box-shadow: 0 8px 22px rgba(10, 6, 24, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.3);
    }
    .floatingchat-donate-button:active {
      transform: translateY(0);
    }
    .floatingchat-donate-button:focus-visible {
      outline: 3px solid #c9ff68;
      outline-offset: 2px;
    }
    .floatingchat-donate-button span {
      margin-left: 0 !important;
      color: #ffffff !important;
    }
    .kofiimg {
      width: 26px !important;
      height: auto;
      display: block;
      flex-shrink: 0;
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.25));
    }
    @media (prefers-reduced-motion: reduce) {
      .floatingchat-donate-button { transition: none; }
    }
  `;

  function applyHostStyles() {
    if (document.getElementById('kofi-widget-overrides')) return;
    const style = document.createElement('style');
    style.id = 'kofi-widget-overrides';
    style.textContent = HOST_CSS;
    document.head.append(style);
  }

  function syncColorScheme(iframeDocs) {
    const computed = getComputedStyle(document.body).colorScheme;
    const scheme = document.body.classList.contains('light') || computed === 'light' ? 'light' : 'dark';
    document.documentElement.style.setProperty('--kofi-color-scheme', scheme);
    for (const doc of iframeDocs) {
      if (doc?.documentElement) doc.documentElement.style.colorScheme = scheme;
    }
  }

  function enhanceButtonIframe(iframe, iframeDocs) {
    const doc = iframe?.contentDocument;
    if (!doc) return;
    iframeDocs.add(doc);

    if (doc.head && !doc.getElementById('kofi-iframe-theme')) {
      const style = doc.createElement('style');
      style.id = 'kofi-iframe-theme';
      style.textContent = IFRAME_CSS;
      doc.head.append(style);
    }
    syncColorScheme(iframeDocs);

    const button = doc.querySelector('.floatingchat-donate-button');
    if (!button) return;

    const updateWidth = () => {
      const width = Math.ceil(button.getBoundingClientRect().width);
      if (width > 0) {
        document.documentElement.style.setProperty('--kofi-widget-width', `${width + 20}px`);
      }
    };

    updateWidth();
    doc.fonts?.ready?.then(updateWidth);
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(updateWidth).observe(button);
    }
  }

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

    applyHostStyles();
    const iframeDocs = new Set();
    const frames = document.querySelectorAll('iframe.floatingchat-container, iframe.floatingchat-container-mobi');
    frames.forEach(frame => {
      enhanceButtonIframe(frame, iframeDocs);
      frame.addEventListener('load', () => enhanceButtonIframe(frame, iframeDocs));
    });

    if (typeof MutationObserver === 'function') {
      new MutationObserver(() => syncColorScheme(iframeDocs)).observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
      });
    }
  }, { once: true });
  document.head.append(script);
})();
