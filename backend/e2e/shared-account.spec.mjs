import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const commonScriptPath = fileURLToPath(new URL('../portal/nexo-common.js',import.meta.url));
const commonScript = await readFile(commonScriptPath,'utf8');
const homeOrigin = 'https://nexodistrito.lat';
const gamesOrigin = 'https://games.nexodistrito.lat';
const animeOrigin = 'https://anime.nexodistrito.lat';
const mangaOrigin = 'https://manga.nexodistrito.lat';
const newsOrigin = 'https://news.nexodistrito.lat';
const wikiGamesOrigin = 'https://wikigames.nexodistrito.lat';
const sharedOrigins = new Set([
  homeOrigin,
  gamesOrigin,
  animeOrigin,
  mangaOrigin,
  newsOrigin,
  wikiGamesOrigin,
]);
const sessionCookie = '__Secure-neon-auth.session_token=synthetic-fixture';
const setSessionCookie = `${sessionCookie}; Path=/identity; Domain=.nexodistrito.lat; Max-Age=3600; Secure; HttpOnly; SameSite=Lax`;
const clearSessionCookie = '__Secure-neon-auth.session_token=; Path=/identity; Domain=.nexodistrito.lat; Max-Age=0; Secure; HttpOnly; SameSite=Lax';

function documentFor(url) {
  if (url.origin === homeOrigin && url.pathname === '/cuenta/') {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body>
      <button id="synthetic-login" type="button">Iniciar sesión de prueba</button>
      <script>
        document.querySelector('#synthetic-login').addEventListener('click',async()=>{
          const response=await fetch('/identity/sign-in/email',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
          if(!response.ok)throw new Error('Synthetic sign-in failed');
          const returnTo=new URL(location.href).searchParams.get('returnTo');
          location.assign(returnTo);
        });
      </script>
    </body></html>`;
  }
  if (url.origin === gamesOrigin && url.pathname === '/') {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8">
      <script defer src="https://games.nexodistrito.lat/nexo-common.js?v=5"></script></head><body>
      <header class="topbar"><nav class="nexo-account" data-nexo-account aria-label="Cuenta">
        <a class="profile-link" href="/cuenta/" aria-label="Mi cuenta"><span>Mi cuenta</span></a>
      </nav></header><main><h1>Arcade Nexus</h1></main></body></html>`;
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
    <script defer src="https://games.nexodistrito.lat/nexo-common.js?v=5"></script></head><body>
    <a class="skip" href="#main">Saltar</a>
    <header><nav class="nexo-account" data-nexo-account aria-label="Cuenta"></nav></header>
    <main id="main"><nav aria-label="Ecosistema">
      <a href="${gamesOrigin}/">Juegos</a><a href="${animeOrigin}/">Anime</a>
      <a href="${newsOrigin}/">Noticias</a>
    </nav></main>
    <footer><button type="button" data-nexo-cookie-settings hidden>Preferencias de cookies</button></footer>
    </body></html>`;
}

async function installSyntheticServices(page) {
  const counts = { gtm: 0, districtViews: 0, sessionCalls: [] };
  await page.route('**/*',async route=>{
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtm.js') {
      counts.gtm++;
      return route.fulfill({status:200,contentType:'application/javascript',body:''});
    }
    if (!sharedOrigins.has(url.origin)) return route.abort();
    if (url.hostname === 'games.nexodistrito.lat' && url.pathname === '/nexo-common.js') {
      return route.fulfill({status:200,contentType:'application/javascript',body:commonScript});
    }
    if (url.pathname === '/identity/ecosystem-session/') {
      const supplied = await request.allHeaders();
      const origin = supplied.origin ?? homeOrigin;
      const headers = {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true',
        'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
      if (request.method()==='OPTIONS')return route.fulfill({status:204,headers});
      if (request.method()==='POST')return route.fulfill({headers:{...headers,'set-cookie':clearSessionCookie},json:{signedIn:false}});
      const signedIn = (supplied.cookie ?? '').includes(sessionCookie);
      counts.sessionCalls.push({origin,signedIn});
      return route.fulfill({headers,json:{signedIn}});
    }
    if (url.pathname === '/identity/sign-in/email') {
      return route.fulfill({status:200,contentType:'application/json',headers:{'set-cookie':setSessionCookie},body:'{}'});
    }
    if (url.pathname === '/identity/sign-out') {
      return route.fulfill({status:200,contentType:'application/json',headers:{'set-cookie':clearSessionCookie},body:'{}'});
    }
    if (url.pathname === '/api/activity/district-view') {
      counts.districtViews++;
      return route.fulfill({status:204,body:''});
    }
    if (request.resourceType() === 'document') {
      return route.fulfill({status:200,contentType:'text/html',body:documentFor(url)});
    }
    return route.fulfill({status:204,body:''});
  });
  return counts;
}

for (const viewport of [{width:390,height:844},{width:1440,height:900}]) {
  test(`consent can be granted and revoked without activating ads at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    const counts = await installSyntheticServices(page);
    await page.goto(homeOrigin+'/');
    const consentDialog=page.getByRole('dialog',{name:'Tú eliges tus cookies'});
    await expect(consentDialog.getByRole('button',{name:'Aceptar opcionales'})).toBeVisible();
    await expect(consentDialog.getByRole('checkbox')).toHaveCount(0);
    await expect(consentDialog.getByRole('heading')).toBeFocused();
    const box=await consentDialog.boundingBox();
    expect(Math.abs(box.y+box.height/2-viewport.height/2)).toBeLessThan(3);
    expect(counts.gtm).toBe(0);
    expect(counts.districtViews).toBe(0);

    await page.getByRole('button',{name:'Aceptar opcionales'}).click();
    await expect(page.locator('#nexo-consent-banner')).toBeHidden();
    await expect.poll(()=>counts.gtm).toBe(1);
    await expect.poll(()=>counts.districtViews).toBe(1);
    const granted = await page.evaluate(()=>window.dataLayer.some(entry=>
      entry?.[0]==='consent' && entry?.[1]==='update' &&
      entry?.[2]?.analytics_storage==='granted' && entry?.[2]?.ad_storage==='denied'));
    expect(granted).toBe(true);

    await page.evaluate(()=>window.nexoConsent.openSettings());
    await page.getByLabel('Analítica').uncheck();
    await page.getByLabel('Publicidad y contenido de terceros').uncheck();
    await page.getByRole('button',{name:'Guardar preferencias'}).click();
    const denied = await page.evaluate(()=>window.dataLayer.some(entry=>
      entry?.[0]==='consent' && entry?.[1]==='update' &&
      entry?.[2]?.analytics_storage==='denied' && entry?.[2]?.ad_storage==='denied'));
    expect(denied).toBe(true);
    expect(counts.gtm).toBe(1);
    expect(counts.districtViews).toBe(1);

    for (const origin of [gamesOrigin,animeOrigin,mangaOrigin,newsOrigin,wikiGamesOrigin]) {
      await page.goto(origin+'/');
      await expect(page.locator('#nexo-consent-banner')).toBeHidden();
      expect(await page.evaluate(()=>document.cookie.includes('nexo_consent_v1='))).toBe(true);
    }
  });
}

for (const viewport of [{width:390,height:844},{width:1440,height:900}]) {
  test(`synthetic shared session survives Home and all six sites at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    const counts = await installSyntheticServices(page);
    await page.goto(homeOrigin+'/');
    await page.getByRole('button',{name:'Solo necesarias'}).click();
    const signIn = page.getByRole('link',{name:'Iniciar sesión'});
    await expect(signIn).toBeVisible();
    await signIn.click();
    await expect(page).toHaveURL(new RegExp('^'+homeOrigin.replaceAll('.','\\.')+'/cuenta/'));
    expect(new URL(page.url()).searchParams.get('returnTo')).toBe(homeOrigin+'/');
    await page.getByRole('button',{name:'Iniciar sesión de prueba'}).click();
    await expect(page).toHaveURL(homeOrigin+'/');
    await expect(page.locator('[data-nexo-account]')).toContainText('Mi cuenta');
    await expect(page.locator('[data-nexo-account]')).not.toContainText('Iniciar sesión');

    for (const origin of [gamesOrigin,animeOrigin,mangaOrigin,newsOrigin,wikiGamesOrigin]) {
      await page.goto(origin+'/');
      await expect(page.locator('[data-nexo-account]')).toContainText('Mi cuenta');
      await expect(page.locator('[data-nexo-account]')).not.toContainText('Iniciar sesión');
    }
    for (const origin of [gamesOrigin,animeOrigin,mangaOrigin,newsOrigin,wikiGamesOrigin]) {
      expect(counts.sessionCalls.some(call=>call.origin===origin && call.signedIn)).toBe(true);
    }

    await page.goto(animeOrigin+'/');
    await page.locator('[data-nexo-account] summary').click();
    const refresh=page.waitForResponse(response=>response.url()===homeOrigin+'/identity/ecosystem-session/');
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await refresh;
    await expect(page.getByRole('button',{name:'Cerrar sesión'})).toBeVisible();
    await page.getByRole('button',{name:'Cerrar sesión'}).click();
    await expect(page.getByRole('link',{name:'Iniciar sesión'})).toBeVisible();
    for (const origin of [...sharedOrigins]) {
      await page.goto(origin+'/');
      await expect(page.getByRole('link',{name:'Iniciar sesión'})).toBeVisible();
      expect(counts.sessionCalls.some(call=>call.origin===origin && !call.signedIn)).toBe(true);
    }
    expect(await page.evaluate(()=>localStorage.length)).toBe(0);
  });
}

test('necessary-only choice does not load analytics or record visits',async({page})=>{
  const counts = await installSyntheticServices(page);
  await page.goto(homeOrigin+'/');
  await page.getByRole('button',{name:'Solo necesarias'}).click();
  await expect(page.locator('#nexo-consent-banner')).toBeHidden();
  expect(counts.gtm).toBe(0);
  expect(counts.districtViews).toBe(0);
  const choice = await page.evaluate(()=>{
    const cookie=document.cookie.split('; ').find(value=>value.startsWith('nexo_consent_v1='));
    return cookie?JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('='))):null;
  });
  expect(choice).toMatchObject({analytics:false,advertising:false});
});

test('legacy Games preferences do not silently become shared consent',async({page})=>{
  const counts=await installSyntheticServices(page);
  await page.addInitScript(()=>{
    localStorage.setItem('nexus-analytics-consent','no');
    localStorage.setItem('nexus-adsterra-consent','yes');
  });
  await page.goto(gamesOrigin+'/');
  await expect(page.locator('#nexo-consent-banner')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.nexoConsent.current())).toBeNull();
  expect(await page.evaluate(()=>document.cookie.includes('nexo_consent_v1='))).toBe(false);
  expect(await page.evaluate(()=>localStorage.getItem('nexus-adsterra-consent'))).toBeNull();
  expect(counts.gtm).toBe(0);
});

test('revoking consent in another tab updates the shared state without a reload',async({page})=>{
  const firstCounts=await installSyntheticServices(page);
  await page.addInitScript(()=>{
    window.__consentEvents=[];
    document.addEventListener('nexo:consent-change',event=>window.__consentEvents.push(event.detail));
  });
  const second=await page.context().newPage();
  await installSyntheticServices(second);
  await page.goto(gamesOrigin+'/');
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Analítica').check();
  await page.getByLabel('Publicidad y contenido de terceros').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await expect.poll(()=>firstCounts.gtm).toBe(1);

  await second.goto(homeOrigin+'/');
  await expect.poll(()=>second.evaluate(()=>window.nexoConsent.current())).toEqual({
    analytics:true,
    advertising:true,
  });
  await second.evaluate(()=>window.nexoConsent.openSettings());
  await second.getByLabel('Analítica').uncheck();
  await second.getByLabel('Publicidad y contenido de terceros').uncheck();
  await second.getByRole('button',{name:'Guardar preferencias'}).click();
  await expect.poll(()=>page.evaluate(()=>window.nexoConsent.current())).toEqual({
    analytics:false,
    advertising:false,
  });
  await expect.poll(()=>page.evaluate(()=>window.__consentEvents.some(value=>
    value.analytics===false && value.advertising===false))).toBe(true);
  await second.close();
});

test('login return target preserves path query and fragment',async({page})=>{
  await installSyntheticServices(page);
  await page.goto(homeOrigin+'/articulo/demo/?edicion=2#contenido');
  const login=page.getByRole('link',{name:'Iniciar sesión'});
  const loginUrl=new URL(await login.getAttribute('href'));
  expect(loginUrl.searchParams.get('returnTo')).toBe(homeOrigin+'/articulo/demo/?edicion=2#contenido');
});
