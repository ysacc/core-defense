(() => {
  const homeOrigin = 'https://nexodistrito.lat';
  const gamesOrigin = 'https://games.nexodistrito.lat';
  const centralSession = location.origin === homeOrigin || location.origin === gamesOrigin
    || /^(anime|manga|news|wikigames)\.nexodistrito\.lat$/.test(location.hostname);
  const accountOrigin = centralSession ? homeOrigin : location.origin;
  const sessionUrl = centralSession ? new URL('/identity/ecosystem-session/',homeOrigin).href : '/identity/get-session';
  const logoutUrl = centralSession ? sessionUrl : '/identity/sign-out';
  const analyticsContainer = 'GTM-T5SSLH97';
  const consentCookie = 'nexo_consent_v1';
  const productionOrigins = new Set([
    homeOrigin,
    gamesOrigin,
    'https://anime.nexodistrito.lat',
    'https://manga.nexodistrito.lat',
    'https://news.nexodistrito.lat',
    'https://wikigames.nexodistrito.lat',
  ]);
  // Preserve card dimensions when a third-party Playgama cover fails.
  if (location.origin === gamesOrigin) {
    const recoverCover = image => {
      if (!(image instanceof HTMLImageElement)) return;
      const source = image.currentSrc || image.src;
      if (!source.startsWith('https://static.playgama.com/')) return;
      image.removeAttribute('srcset');
      image.src = '/art/nexo-icon.png';
    };
    document.addEventListener('error', event => recoverCover(event.target), true);
    const recoverLoadedCovers = () => {
      document.querySelectorAll('img').forEach(image => {
        if (image.complete && image.naturalWidth === 0) recoverCover(image);
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', recoverLoadedCovers, {once:true});
    } else {
      recoverLoadedCovers();
    }
  }
  const style = document.createElement('style');
  style.textContent = `
    .nexo-account{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
    .nexo-account-header{display:flex;justify-content:flex-end;padding:8px 12px;position:relative;z-index:10}
    .nexo-account a,.nexo-account button,.nexo-account summary,.nexo-consent-settings{font:inherit;color:inherit}
    .nexo-account a,.nexo-account button,.nexo-account summary{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:8px 12px;border:1px solid currentColor;border-radius:9px;background:transparent;text-decoration:none;cursor:pointer}
    .nexo-account details{position:relative}
    .nexo-account summary{list-style:none}
    .nexo-account summary::-webkit-details-marker{display:none}
    .nexo-account-menu{position:absolute;z-index:20;right:0;top:calc(100% + 6px);display:grid;min-width:180px;gap:6px;padding:8px;border:1px solid currentColor;border-radius:10px;background:#171728;box-shadow:0 10px 24px #0008}
    .nexo-account-menu a,.nexo-account-menu button{width:100%;justify-content:flex-start}
    .nexo-account button,.nexo-consent-settings{cursor:pointer}
    .nexo-account a:focus-visible,.nexo-account button:focus-visible,.nexo-account summary:focus-visible,.nexo-consent-settings:focus-visible,.nexo-consent-banner button:focus-visible,.nexo-consent-banner input:focus-visible{outline:3px solid #e5c4ff;outline-offset:3px}
    .nexo-account-status{font-size:.8rem;color:inherit}
    .nexo-install-link,.nexo-account .nexo-install-link{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:6px 10px;border:1px solid #c9ff68;border-radius:9px;background:linear-gradient(115deg,#c9ff68,#ddff9c);color:#162200;font:800 14px/1.2 system-ui,sans-serif;text-decoration:none;white-space:nowrap}
    .nexo-install-link:hover,.nexo-account .nexo-install-link:hover{background:#e1ffa4;color:#162200;box-shadow:0 0 12px #c9ff6860}
    .nexo-install-link:focus-visible{outline:3px solid #e5c4ff;outline-offset:3px}
    .nexo-install-icon{display:grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#162200;color:#c9ff68;flex:none}
    body.nexo-ui{
      --nexo-title-size:clamp(30.4px,4vw,57.6px);
      --nexo-section-size:clamp(23.2px,3vw,36px);
      font:15px/1.5 system-ui,sans-serif
    }
    .nexo-topbar{--nexo-bar-height:62px;--nexo-bar-ink:#fffaf1;--nexo-bar-muted:#afaac4;--nexo-bar-panel:#1a1928;--nexo-bar-border:#35324a;--nexo-bar-accent:#c9ff68;font:15px/1.5 system-ui,sans-serif}
    .nexo-topbar:not(.topbar):is(.wiki-bar,.news-bar,.mast,.district-header,.media-header){
      position:sticky;top:0;z-index:12;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
      align-items:center;gap:8px 16px;width:100%;max-width:none;min-height:var(--nexo-bar-height);margin:0;
      padding:8px clamp(12px,2vw,30px);background:#141420;color:var(--nexo-bar-ink);
      border:0;border-bottom:1px solid var(--nexo-bar-border)
    }
    .nexo-topbar:not(.topbar).media-header{grid-template-columns:minmax(0,1fr) auto}
    .nexo-topbar:not(.topbar)>:is(.brand,.wordmark,.district-brand){
      display:inline-flex;align-items:center;justify-self:start;gap:8px;min-width:0;
      color:var(--nexo-bar-ink);font:950 17px/1.04 system-ui,sans-serif;letter-spacing:-.025em;text-decoration:none
    }
    .nexo-topbar:not(.topbar)>:is(.brand,.wordmark,.district-brand)>span:first-child[aria-hidden=true]{
      display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;margin:0;
      border-radius:10px;background:var(--nexo-bar-accent);color:#162200;transform:rotate(-7deg)
    }
    .nexo-topbar:not(.topbar)>:is(.brand,.wordmark,.district-brand)>small{
      font-size:10px;font-weight:800;color:var(--nexo-bar-muted);letter-spacing:.045em
    }
    .nexo-topbar:not(.topbar)>nav:not(.nexo-account){display:flex;justify-content:center;flex-wrap:wrap;gap:2px 6px;margin:0}
    .nexo-topbar:not(.topbar)>nav:not(.nexo-account)>a{
      display:inline-flex;align-items:center;min-height:36px;padding:5px 9px;margin:0;
      border-radius:8px;color:var(--nexo-bar-muted);font-family:system-ui,sans-serif;font-size:14px;font-weight:650;text-decoration:none
    }
    .nexo-topbar:not(.topbar)>nav:not(.nexo-account)>a:is(:hover,[aria-current=page]){
      background:#232139;color:var(--nexo-bar-ink)
    }
    header.nexo-topbar > nav.nexo-account{justify-self:end;grid-column:-2 / -1;grid-row:1;gap:7px;flex-wrap:nowrap}
    .nexo-topbar .nexo-account :is(.profile-link,summary){
      display:inline-flex;align-items:center;justify-content:center;min-height:40px;height:40px;
      padding:6px 11px;border:1px solid #4b435e;border-radius:9px;background:var(--nexo-bar-panel);
      color:var(--nexo-bar-ink);font-family:system-ui,sans-serif;font-size:14px;font-weight:700;text-decoration:none;white-space:nowrap
    }
    .nexo-topbar .nexo-account .profile-icon{display:none}
    .nexo-topbar .nexo-account .nexo-account-status{max-width:10ch;line-height:1.2}
    .nexo-topbar .nexo-account .nexo-install-link{height:40px;font:800 14px/1.2 system-ui,sans-serif}
    body.nexus.light .nexo-topbar{--nexo-bar-ink:#241a35;--nexo-bar-panel:#fff}
    body.nexo-app-installed .nexo-topbar .nexo-install-link{display:none}
    body.nexo-ui :is(.district-intro h1,.wiki-hero h1,.news-masthead h1,main#main .hero h1,.district-games h2,.news-lead-copy h2){
      font:850 var(--nexo-title-size)/1.04 system-ui,sans-serif;letter-spacing:-.045em
    }
    body.nexo-ui :is(.wiki #catalog h2,.news-tools h2,#juegos .section-title h2){
      font:800 var(--nexo-section-size)/1.15 system-ui,sans-serif;letter-spacing:-.035em
    }
    body.nexo-ui :is(.district-intro p,.wiki-hero-copy p,.news-masthead p,main#main .hero p){
      font:400 15px/1.5 system-ui,sans-serif
    }
    body.nexo-ui .news-row h3{font:800 clamp(18px,2vw,25px)/1.15 system-ui,sans-serif}
    .nexo-topbar-toggle{display:none}
    @media(max-width:900px){
      .nexo-topbar:not(.topbar):is(.wiki-bar,.news-bar,.mast,.district-header){
        grid-template-columns:minmax(0,1fr) auto auto;gap:4px 8px
      }
      .nexo-topbar .nexo-topbar-toggle{
        display:grid;grid-column:2;grid-row:1;place-items:center;width:40px;height:40px;padding:0;
        border:1px solid var(--nexo-bar-border);border-radius:9px;background:var(--nexo-bar-panel);color:var(--nexo-bar-ink);cursor:pointer
      }
      .nexo-topbar:not(.topbar)>nav:not(.nexo-account){
        display:none;position:absolute;top:100%;inset-inline:0;padding:8px 12px;
        justify-content:flex-start;border-bottom:1px solid var(--nexo-bar-border);background:#141420
      }
      .nexo-topbar .nexo-topbar-toggle[aria-expanded=true]+nav:not(.nexo-account){display:flex}
    }
    @media(max-width:520px){
      .nexo-topbar:not(.topbar)>:is(.brand,.wordmark,.district-brand){font-size:14px}
      .nexo-topbar:not(.topbar)>:is(.brand,.wordmark,.district-brand)>small{display:none}
      .nexo-topbar .nexo-account{gap:4px}
      .nexo-topbar .nexo-account .profile-icon{display:inline-flex}
      .nexo-topbar .nexo-account .profile-label{display:none}
      .nexo-topbar .nexo-account .nexo-account-status{display:none}
    }
    .nexo-install-only{display:flex;justify-content:flex-end;padding:6px 12px}
    @media(max-width:520px){.nexo-install-link,.nexo-account .nexo-install-link{min-width:40px;padding:5px;justify-content:center}.nexo-install-label{display:none}}
    .nexo-consent-banner{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(390px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;padding:20px;border:1px solid #605378;border-radius:16px;background:linear-gradient(145deg,#242036,#171a2a);color:#f8f6ff;box-shadow:0 12px 36px #08071580;font:14px/1.45 system-ui,sans-serif}
    .nexo-consent-banner::backdrop{background:#09081685}
    .nexo-consent-banner:not([open]),.nexo-consent-banner [hidden]{display:none!important}
    .nexo-consent-banner .nexo-consent-note{font-size:.8rem;margin-bottom:14px}
    .district-network-promo{box-sizing:border-box;width:min(390px,100%);margin:20px auto}
    .district-network-promo a{box-sizing:border-box;display:grid;grid-template-columns:76px minmax(0,1fr) auto;align-items:center;gap:10px;padding:6px 10px 6px 6px;border:1px solid #5b5170;border-radius:12px;background:linear-gradient(110deg,#242036,#192431);color:#f5f1ff;text-decoration:none;font:14px/1.3 system-ui,sans-serif}
    .district-network-promo a:hover{border-color:#bf9af6;color:#fff}
    .district-network-promo a:focus-visible{outline:2px solid #d4bfff;outline-offset:3px}
    .district-network-promo img{display:block;width:76px;height:54px;object-fit:cover;border-radius:7px}
    .district-network-promo small,.district-network-promo strong{display:block}
    .district-network-promo small{color:#d5c1f2;font-size:.72rem}
    .district-network-arrow{color:#ccff75;font-size:1.15rem}
    .nexo-consent-banner h2{margin:0 0 5px;font-size:1.05rem;line-height:1.25;letter-spacing:0}
    .nexo-consent-banner p{margin:0 0 12px;color:#ded9eb}
    .nexo-consent-banner a{color:inherit;text-decoration:underline}
    .nexo-consent-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .nexo-consent-banner button{flex:1;min-height:44px;padding:8px;border:1px solid #77708d;border-radius:9px;background:#242238;color:#fff;font:inherit;cursor:pointer}
    .nexo-consent-banner button:hover,.nexo-consent-settings:hover{background:#40365d;color:#fff}
    .nexo-consent-banner [data-consent-accept]{background:#caff72;border-color:#caff72;color:#1a230b;font-weight:750}
    .nexo-consent-banner [data-consent-accept]:hover{background:#deff9d;color:#1a230b}
    html:not([data-nexo-privacy-page]) [data-nexo-cookie-settings]{display:none!important}
    .nexo-consent-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));margin:12px 0}
    .nexo-consent-option{display:grid;gap:4px;padding:10px;border:1px solid #514762;border-radius:9px}
    .nexo-consent-option label{display:flex;align-items:center;gap:8px;font-weight:700}
    .nexo-consent-option small{color:#ded9eb}
    .nexo-consent-settings{padding:8px 10px;border:0;border-radius:8px;background:transparent}
    @media(max-width:560px){.nexo-account{gap:4px}.nexo-account a,.nexo-account button,.nexo-account summary{min-height:36px;padding:6px 8px;font-size:.88rem}.nexo-consent-banner{padding:12px}}
  `;
  document.head.append(style);

  function accountMount() {
    if (location.pathname.startsWith('/cuenta/')) return null;
    const existing = document.querySelector('[data-nexo-account]');
    if (existing) return existing;
    const header = [...document.querySelectorAll('header')]
      .find(candidate => !candidate.classList.contains('partner-toolbar'));
    if (!header) return null;
    const mount = document.createElement('nav');
    mount.setAttribute('aria-label','Cuenta');
    mount.className = 'nexo-account';
    mount.dataset.nexoAccount = '';
    header.append(mount);
    return mount;
  }

  function applyTopbar() {
    if (!productionOrigins.has(location.origin)) return;
    document.body.classList.add('nexo-ui');
    const bar = document.querySelector('header:is(.topbar,.district-header,.wiki-bar,.news-bar,.mast,.media-header)');
    if (!bar) return;
    bar.classList.add('nexo-topbar');
    const navigation = bar.querySelector(':scope > nav:not(.nexo-account)');
    if (!navigation || bar.querySelector('.nexo-topbar-toggle')) return;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nexo-topbar-toggle';
    navigation.id ||= 'nexo-site-navigation';
    toggle.setAttribute('aria-label','Menú de sitios');
    toggle.setAttribute('aria-controls',navigation.id);
    toggle.setAttribute('aria-expanded','false');
    toggle.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    navigation.before(toggle);
    toggle.addEventListener('click',()=>{
      toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
    });
    bar.addEventListener('keydown',event=>{
      if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
      toggle.setAttribute('aria-expanded','false');
      toggle.focus();
    });
  }

  let installLink;
  function installAccess() {
    if (!productionOrigins.has(location.origin) || document.querySelector('.rail-install')) return;
    if (!installLink) {
      installLink = document.createElement('a');
      installLink.className = 'nexo-install-link';
      installLink.href = new URL('/#instalar',homeOrigin).href;
      installLink.setAttribute('aria-label','Instala la app de NexoDistrito');
      installLink.innerHTML = '<span class="nexo-install-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/></svg></span><span class="nexo-install-label">Instala ya</span>';
    }
    if (mount) {
      if (installLink.parentElement !== mount) mount.prepend(installLink);
      return;
    }
    if (installLink.isConnected) return;
    const header = document.querySelector('header');
    if (header) header.append(installLink);
    else {
      const container = document.createElement('div');
      container.className = 'nexo-install-only';
      container.append(installLink);
      document.body.prepend(container);
    }
  }

  let mount = accountMount();
  let currentUser = null;
  let sessionState = 'checking';
  let checkingSession = false;

  function returnTarget() {
    const url = new URL(location.pathname + location.search + location.hash,location.origin);
    return url.href;
  }

  function loginUrl() {
    const target = new URL('/cuenta/',accountOrigin);
    target.searchParams.set('returnTo',returnTarget());
    return target.href;
  }

  function renderAccount() {
    if (!mount) return;
    mount.replaceChildren(...(installLink?.parentElement === mount ? [installLink] : []));
    applyTopbar();
    installAccess();
    mount.setAttribute('aria-busy',String(sessionState === 'checking'));
    if (sessionState === 'checking') {
      const status = document.createElement('span');
      status.className = 'nexo-account-status';
      status.setAttribute('role','status');
      status.textContent = 'Comprobando sesión…';
      mount.append(status);
      return;
    }

    if (currentUser) {
      const details = document.createElement('details');
      details.className = 'nexo-account-details';
      const summary = document.createElement('summary');
      summary.textContent = 'Mi cuenta';
      summary.setAttribute('aria-label','Mi cuenta, abrir menú de cuenta');
      const menu = document.createElement('div');
      menu.className = 'nexo-account-menu';
      const accountLink = document.createElement('a');
      accountLink.href = new URL('/cuenta/',accountOrigin).href;
      accountLink.textContent = 'Abrir mi cuenta';
      const signOut = document.createElement('button');
      signOut.type = 'button';
      signOut.textContent = 'Cerrar sesión';
      signOut.addEventListener('click',async()=>{
        signOut.disabled = true;
        try {
          const response = await fetch(logoutUrl,{
            method:'POST',
            credentials:centralSession ? 'include' : 'same-origin',
            cache:'no-store',
            headers:{'content-type':'application/json','accept':'application/json'},
            body:'{}',
          });
          if (!response.ok) throw new Error('No se pudo cerrar la sesión.');
          currentUser = null;
          sessionState = 'guest';
        } catch (error) {
          console.error('NexoDistrito: no se pudo cerrar la sesión.',error);
          sessionState = 'error';
        } finally {
          renderAccount();
        }
      });
      menu.append(accountLink,signOut);
      details.append(summary,menu);
      mount.append(details);
    } else {
      const account = document.createElement('a');
      account.className = 'profile-link';
      account.setAttribute('aria-label','Iniciar sesión');
      account.href = loginUrl();
      const icon = document.createElement('span');
      icon.className = 'profile-icon';
      icon.setAttribute('aria-hidden','true');
      icon.textContent = '◈';
      const text = document.createElement('span');
      text.className = 'profile-label';
      text.textContent = 'Iniciar sesión';
      account.append(icon,text);
      mount.append(account);
    }

    if (sessionState === 'error') {
      const status = document.createElement('span');
      status.className = 'nexo-account-status';
      status.setAttribute('role','status');
      status.textContent = 'No se pudo verificar la sesión.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Reintentar';
      retry.addEventListener('click',()=>void refreshSession());
      mount.append(status,retry);
    }
  }

  async function refreshSession() {
    if (!mount || checkingSession) return;
    checkingSession = true;
    const previousState = sessionState;
    try {
      const response = await fetch(sessionUrl,{
        credentials:centralSession ? 'include' : 'same-origin',
        cache:'no-store',
        headers:{accept:'application/json'},
      });
      if (response.status === 401) {
        currentUser = null;
        sessionState = 'guest';
      } else {
        if (!response.ok) throw new Error(`Consulta de sesión fallida (${response.status}).`);
        const body = await response.text();
        const session = body ? JSON.parse(body) : null;
        if (centralSession && typeof session?.signedIn === 'boolean') {
          currentUser = session.signedIn;
          sessionState = currentUser ? 'signed-in' : 'guest';
        } else if (session === null) {
          currentUser = null;
          sessionState = 'guest';
        } else if (Object.hasOwn(session,'user')) {
          currentUser = session.user;
          sessionState = currentUser ? 'signed-in' : 'guest';
        } else if (session.data && Object.hasOwn(session.data,'user')) {
          currentUser = session.data.user;
          sessionState = currentUser ? 'signed-in' : 'guest';
        }
        else throw new Error('Respuesta de sesión inesperada.');
      }
    } catch (error) {
      sessionState = 'error';
      console.error('NexoDistrito: no se pudo consultar la sesión.',error);
    } finally {
      checkingSession = false;
      if (sessionState !== previousState) renderAccount();
    }
  }

  function readConsent() {
    const raw = document.cookie.split(';').map(value=>value.trim())
      .find(value=>value.startsWith(consentCookie+'='));
    if (!raw) return null;
    try {
      const value = JSON.parse(decodeURIComponent(raw.slice(consentCookie.length+1)));
      if (value.version !== 1 || typeof value.analytics !== 'boolean' || typeof value.advertising !== 'boolean')
        return null;
      return {analytics:value.analytics,advertising:value.advertising};
    } catch (error) {
      console.warn('NexoDistrito: preferencia de cookies inválida; se solicitará una nueva elección.',error);
      return null;
    }
  }

  function writeConsent(value) {
    const cookieValue = encodeURIComponent(JSON.stringify({
      version:1,
      analytics:value.analytics,
      advertising:value.advertising,
    }));
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    const domain = productionOrigins.has(location.origin) ? '; Domain=.nexodistrito.lat' : '';
    document.cookie = `${consentCookie}=${cookieValue}; Path=/; Max-Age=31536000; SameSite=Lax${secure}${domain}`;
  }

  function clearLegacyConsent() {
    if (location.hostname !== new URL(gamesOrigin).hostname) return;
    try {
      for (const key of ['nexus-analytics-consent','nexus-adsterra-consent','nexus-display-consent'])
        localStorage.removeItem(key);
    } catch (error) {
      console.warn('NexoDistrito: no se pudieron retirar las preferencias anteriores.',error);
    }
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
  const denied = {
    analytics_storage:'denied',
    ad_storage:'denied',
    ad_user_data:'denied',
    ad_personalization:'denied',
  };
  window.gtag('consent','default',denied);
  let gtmLoaded = Boolean(document.querySelector('script[data-nexo-gtm]'));

  function clearCookies(prefixes) {
    const names = document.cookie.split(';').map(value=>value.trim().split('=')[0])
      .filter(name=>prefixes.some(prefix=>name.startsWith(prefix)));
    const domain = productionOrigins.has(location.origin) ? '; Domain=.nexodistrito.lat' : '';
    for (const name of names) {
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${domain}`;
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  }

  // Anonymous first-party game page and iframe observations. No identity, no ad data.
  let trafficPageId, trafficPending=Promise.resolve();
  const trafficStages=new Set();
  function gameTrafficContext(){
    if(location.origin!==gamesOrigin)return null;
    const partner=document.querySelector('.partner-stage[data-provider][data-game],.partner-panel[data-provider][data-game]');
    if(partner && /^\/colaboradores\/[a-z0-9-]+\/?$/.test(location.pathname))return {provider:partner.dataset.provider,game:partner.dataset.game};
    const own=location.pathname.match(/^\/juegos\/([a-z0-9-]+)\/?$/);
    return own ? {provider:'nexo',game:own[1]} : null;
  }
  function gameTrafficPermitted(){
    return window.nexoConsent?.current()?.analytics===true && navigator.globalPrivacyControl!==true &&
      document.visibilityState==='visible' && !document.prerendering;
  }
  function recordGameStage(stage){
    const context=gameTrafficContext();
    if(!context || !gameTrafficPermitted() || trafficStages.has(stage))return;
    if(context.provider==='nexo' && stage!=='view')return;
    if(stage==='frame-load' && !trafficStages.has('frame-request'))return;
    if(stage!=='view' && !trafficStages.has('view'))recordGameStage('view');
    if(stage!=='view' && !trafficStages.has('view'))return;
    trafficPageId??=crypto.randomUUID?.();
    if(!trafficPageId)return;
    trafficStages.add(stage);
    // GTM can route these custom events to GA4; never pass the dedupe ID.
    window.dataLayer.push({event:'nexo_game_'+stage.replaceAll('-','_'),game_provider:context.provider,game_slug:context.game});
    trafficPending=trafficPending.then(async()=>{
      if(!gameTrafficPermitted())return;
      const response=await fetch('/api/activity/game-traffic',{method:'POST',credentials:'omit',keepalive:true,referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({id:trafficPageId,...context,stage})});
      if(!response.ok)throw Error('Game traffic '+response.status);
    }).catch(()=>{});
  }
  window.nexoGameAnalytics={record:recordGameStage};
  document.addEventListener('visibilitychange',()=>recordGameStage('view'));
  window.addEventListener('pageshow',()=>recordGameStage('view'));

  function updateConsentState(value) {
    window.nexoConsent.currentValue = value;
    window.gtag('consent','update',{
      analytics_storage:value?.analytics?'granted':'denied',
      ad_storage:'denied',
      ad_user_data:'denied',
      ad_personalization:'denied',
    });
    if (value?.analytics && !gtmLoaded && productionOrigins.has(location.origin)) {
      const script = document.createElement('script');
      script.async = true;
      script.dataset.nexoGtm = '';
      script.src = `https://www.googletagmanager.com/gtm.js?id=${analyticsContainer}`;
      script.addEventListener('error',()=>console.error('NexoDistrito: no se pudo cargar Google Tag Manager.'));
      window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
      document.head.append(script);
      gtmLoaded = true;
    }
    if (!value?.analytics) clearCookies(['_ga','_gid','_gat']);
    if (!value?.advertising) clearCookies(['_gcl']);
    const effectiveValue = value ?? {analytics:false,advertising:false};
    document.dispatchEvent(new CustomEvent('nexo:consent-change',{detail:effectiveValue}));
    if (value) recordDistrictView(value);
    if(value?.analytics)recordGameStage('view');
  }

  function applyConsent(value) {
    const next = {analytics:Boolean(value.analytics),advertising:Boolean(value.advertising)};
    writeConsent(next);
    clearLegacyConsent();
    updateConsentState(next);
  }

  function syncConsent() {
    const stored = readConsent();
    const current = window.nexoConsent.current();
    if ((!stored && !current) || (stored && current &&
        stored.analytics === current.analytics && stored.advertising === current.advertising)) return;
    updateConsentState(stored);
    if (!stored) showSettings(false);
    else if (banner?.open && banner.dataset.mode === 'initial') banner.close();
  }

  function recordDistrictView(value) {
    if (location.origin !== homeOrigin || location.pathname !== '/' || !value.analytics) return;
    try {
      if (sessionStorage.getItem('nexo-district-view-recorded') === 'yes') return;
      sessionStorage.setItem('nexo-district-view-recorded','yes');
    } catch (error) {
      console.error('NexoDistrito: no se pudo guardar el control de medición de visita.',error);
      return;
    }
    fetch('/api/activity/district-view',{
      method:'POST',
      credentials:'omit',
      keepalive:true,
      referrerPolicy:'no-referrer',
    }).then(response=>{
      if (!response.ok) throw new Error(`Registro de visita fallido (${response.status}).`);
    }).catch(error=>console.error('NexoDistrito: no se pudo registrar la visita consentida.',error));
  }

  function installNetworkPromo() {
    if (![homeOrigin,'https://news.nexodistrito.lat','https://wikigames.nexodistrito.lat'].includes(location.origin)) return;
    if (/^\/(?:admin|cuenta|privacidad|terminos)(?:\/|$)/.test(location.pathname)) return;
    const main = document.querySelector('main');
    if (!main || main.querySelector('.district-network-promo')) return;
    const section = document.createElement('section');
    section.className = 'district-network-promo';
    section.setAttribute('aria-label','Explora NexoDistrito');
    section.innerHTML = `<a href="${gamesOrigin}/">
      <img src="${gamesOrigin}/art/overdrive-hero-small.webp" width="76" height="54" alt="" loading="lazy" decoding="async">
      <span><small>Arcade Nexus · NexoDistrito</small><strong>Descubre tu próximo juego</strong></span>
      <span class="district-network-arrow" aria-hidden="true">→</span>
    </a>`;
    main.append(section);
  }

  function createBanner() {
    const banner = document.createElement('dialog');
    banner.className = 'nexo-consent-banner';
    banner.id = 'nexo-consent-banner';
    banner.setAttribute('aria-labelledby','nexo-consent-title');
    banner.setAttribute('aria-describedby','nexo-consent-description');
    banner.innerHTML = `
      <h2 id="nexo-consent-title" tabindex="-1">Tú eliges tus cookies</h2>
      <p id="nexo-consent-description" data-consent-copy>La publicidad ayuda a mantener Nexus gratis. Con tu permiso activamos publicidad, analítica y juegos externos.</p>
      <p class="nexo-consent-note">${productionOrigins.has(location.origin) && location.origin !== homeOrigin ? '<span data-consent-game-note>Monetag OnClick o Adsterra Popunder pueden abrir publicidad en otra pestaña al interactuar con el contenido. Los servicios externos pueden mostrar su propia publicidad. </span>' : ''}<a href="${homeOrigin}/privacidad/">Más información</a></p>
      <div class="nexo-consent-actions" data-consent-actions>
        <button type="button" data-consent-necessary>Solo necesarias</button>
        <button type="button" data-consent-accept>Aceptar opcionales</button>
      </div>
      <div data-consent-settings hidden>
        <div class="nexo-consent-options">
          <div class="nexo-consent-option"><label><input type="checkbox" data-consent-analytics> Analítica</label><small>Medición opcional del uso del sitio.</small></div>
          <div class="nexo-consent-option"><label><input type="checkbox" data-consent-advertising> Publicidad y contenido de terceros</label><small>Permite cargar proveedores publicitarios configurados y juegos externos como Playgama y GameMonetize.</small></div>
        </div>
        <div class="nexo-consent-actions"><button type="button" data-consent-save>Guardar preferencias</button><button type="button" data-consent-cancel>Volver</button></div>
      </div>`;
    document.body.append(banner);
    const keepNecessary=()=>{
      if (banner.dataset.mode === 'player') banner.close();
      else save({analytics:false,advertising:false});
    };
    banner.querySelector('[data-consent-necessary]').addEventListener('click',keepNecessary);
    banner.querySelector('[data-consent-accept]').addEventListener('click',()=>save({
      analytics:banner.dataset.mode === 'player' ? window.nexoConsent.current()?.analytics === true : true,
      advertising:true,
    }));
    banner.addEventListener('cancel',event=>{
      event.preventDefault();
      if (banner.dataset.mode === 'settings') banner.close();
      else keepNecessary();
    });
    banner.querySelector('[data-consent-save]').addEventListener('click',()=>{
      save({
        analytics:banner.querySelector('[data-consent-analytics]').checked,
        advertising:banner.querySelector('[data-consent-advertising]').checked,
      });
    });
    banner.querySelector('[data-consent-cancel]').addEventListener('click',()=>banner.close());
    return banner;
  }

  let banner;
  function showSettings(configure, player = false) {
    if (!banner?.isConnected) banner = createBanner();
    const current = window.nexoConsent.current();
    const heading = banner.querySelector('#nexo-consent-title');
    banner.dataset.mode = player ? 'player' : configure ? 'settings' : 'initial';
    heading.textContent = player ? 'Cargar juego externo' : configure ? 'Preferencias de cookies' : 'Tú eliges tus cookies';
    banner.querySelector('[data-consent-copy]').textContent = player
      ? 'Este juego usa un reproductor externo que puede mostrar anuncios. Autoriza la publicidad para cargarlo.'
      : configure ? 'Elige qué cookies opcionales quieres activar.'
      : 'La publicidad ayuda a mantener Nexus gratis. Con tu permiso activamos publicidad, analítica y juegos externos.';
    const gameNote = banner.querySelector('[data-consent-game-note]');
    if (gameNote) gameNote.hidden = player || configure;
    banner.querySelector('[data-consent-settings]').hidden = !configure;
    banner.querySelector('[data-consent-actions]').hidden = configure;
    banner.querySelector('[data-consent-necessary]').textContent = player ? 'Ahora no' : 'Solo necesarias';
    banner.querySelector('[data-consent-accept]').textContent = player ? 'Cargar juego' : 'Aceptar opcionales';
    banner.querySelector('[data-consent-analytics]').checked = current?.analytics ?? false;
    banner.querySelector('[data-consent-advertising]').checked = current?.advertising ?? false;
    if (!banner.open) banner.showModal();
    heading.focus();
  }

  function save(value) {
    applyConsent({analytics:Boolean(value.analytics),advertising:Boolean(value.advertising)});
    if (banner?.open) banner.close();
  }

  window.nexoConsent = {
    current:()=>window.nexoConsent.currentValue,
    openSettings:()=>showSettings(true),
    requestGameConsent:()=>showSettings(false,true),
    currentValue:readConsent(),
  };
  if (location.pathname.replace(/\/$/, '') === '/privacidad') {
    document.documentElement.dataset.nexoPrivacyPage = '';
    document.addEventListener('click',event=>{
      if (event.target.closest?.('[data-nexo-cookie-settings]')) showSettings(true);
    });
  }
  applyTopbar();
  installAccess();
  installNetworkPromo();
  clearLegacyConsent();
  if (mount) {
    renderAccount();
    void refreshSession();
  }
  window.addEventListener('pageshow',event=>{
    syncConsent();
    // Initial navigation already checks the session above. Refresh on BFCache restore.
    if (event.persisted) void refreshSession();
  });
  window.addEventListener('focus',syncConsent);
  document.addEventListener('visibilitychange',()=>{
    if (document.visibilityState === 'visible') {
      syncConsent();
      void refreshSession();
    }
  });
  window.setInterval(()=>{
    if (document.visibilityState === 'visible') syncConsent();
  },1000);
  const observer = new MutationObserver(()=>{
    if (mount?.isConnected && (!installLink || installLink.isConnected)) return;
    if (!mount?.isConnected) {
      mount = accountMount();
      if (mount) {
        renderAccount();
        void refreshSession();
      }
    }
    installAccess();
  });
  observer.observe(document.body,{childList:true,subtree:true});

  const savedConsent = window.nexoConsent.current();
  if (savedConsent) {
    updateConsentState(savedConsent);
  } else {
    window.gtag('consent','update',denied);
    showSettings(false);
  }
})();
