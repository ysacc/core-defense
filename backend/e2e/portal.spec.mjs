import { test, expect } from '@playwright/test';
import offline from '../../catalog-data.mjs';

const fixtures=offline.map(game=>({slug:game.id,title:game.title,description:game.desc,category:'arcade',url:game.url}));
async function routeApprovedHost(page){
  await page.route('http://games.nexodistrito.lat:3175/**',route=>{
    const url=new URL(route.request().url());
    url.hostname='127.0.0.1';
    return route.fallback({url:url.toString()});
  });
}
test.beforeEach(async({page})=>{
  if(process.env.NEXUS_TEST_URL)return;
  await page.route('**/identity/get-session',route=>route.fulfill({
    status:401,contentType:'application/json',body:'{}',
  }));
  await page.route(/\/api\//,async route=>{
    const path=new URL(route.request().url()).pathname;
    const result=path==='/api/games'?fixtures:[];
    await route.fulfill({json:result});
  });
});

test('catalog search, local favorite, recent history, keyboard and theme',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#games .tile')).toHaveCount(fixtures.length);
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.getByRole('searchbox').fill('logica 2048');
  // Search combines tokens and returns a real filtered subset.
  await page.getByRole('searchbox').fill('2048');
  await expect(page.locator('#games .tile')).toHaveCount(1);
  await page.getByRole('button',{name:'Favorito: 2048 Evolution'}).click();
  await expect(page.getByRole('button',{name:'Favorito: 2048 Evolution'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('searchbox').clear();
  await page.locator('summary').filter({hasText:'Tu biblioteca'}).click();
  await page.getByRole('button',{name:'Favoritos',exact:true}).click();
  await expect(page.locator('#games .tile')).toHaveCount(1);
  await page.locator('#games .tile a').click();
  await expect(page).toHaveURL(/\/juegos\/2048/);
  await expect(page.locator('.nexus-game-tools')).toBeVisible();
  await page.goto('/');
  await expect(page.locator('#continue-games a[href="/juegos/2048/"]')).toBeVisible();
  await page.getByRole('button',{name:'Cambiar tema'}).click();
  await expect(page.locator('body')).toHaveClass(/light/);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/light/);
});

test('catalog paginates results and resets the page for a search',async({page})=>{
  const extras=Array.from({length:28},(_,index)=>({
    slug:'pagination-'+index,title:'ZZ Paginación '+String(index).padStart(2,'0'),
    description:'Juego de prueba',category:'arcade',url:'/juegos/pagination-'+index+'/',
  }));
  await page.route('**/api/games',route=>route.fulfill({json:[...fixtures,...extras]}));
  await page.goto('/');
  await expect(page.locator('#game-page-number')).toHaveText('Página 1 de 3');
  await expect(page.locator('#games .tile')).toHaveCount(24);
  await page.getByRole('button',{name:'Siguiente',exact:true}).click();
  await expect(page.locator('#game-page-number')).toHaveText('Página 2 de 3');
  await expect(page.locator('#list-title')).toBeFocused();
  await page.getByRole('searchbox').fill('ZZ Paginación 27');
  await expect(page.locator('#games .tile')).toHaveCount(1);
  await expect(page.locator('#games .tile h3')).toHaveText('ZZ Paginación 27');
  await expect(page.locator('#game-pages')).toBeHidden();
  await page.getByRole('searchbox').clear();
  await expect(page.locator('#game-page-number')).toHaveText('Página 1 de 3');
});

test('shared account script mounts login on a static page without a header',async({page,request})=>{
  const asset=await request.get('/nexo-common.js?v=5');
  expect(asset.ok()).toBe(true);
  expect(asset.headers()['content-type']).toContain('javascript');
  await page.goto('/acerca/');
  await expect(page.locator('.nexo-account-header')).toBeVisible();
  await expect(page.getByRole('link',{name:'Iniciar sesión'})).toBeVisible();
});

for(const viewport of [{width:390,height:844},{width:768,height:1024},{width:1440,height:900}]) {
  test('responsive '+viewport.width,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('#games .tile')).toHaveCount(fixtures.length);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    if(viewport.width<=850){
      const menu=page.getByRole('button',{name:'Abrir navegación'});
      await menu.click();
      await expect(page.getByRole('button',{name:'Recientes',exact:true})).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
    }
  });
}

test('PWA caches the public game shell and never includes a private route',async({page,context})=>{
  await page.goto('/');
  await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration())?.active)),{timeout:12000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  const paths=await page.evaluate(async()=>{
    const keys=await caches.keys(), cache=await caches.open(keys.find(key=>key.startsWith('arcade-nexus-')));
    return (await cache.keys()).map(request=>new URL(request.url).pathname);
  });
  expect(paths).toContain('/juegos/2048/');
  expect(paths.some(path=>/^\/(api|cuenta|admin)(\/|$)/.test(path))).toBe(false);
  await context.setOffline(true);
  await page.goto('/juegos/2048/');
  await expect(page.getByRole('button',{name:'Nueva partida'})).toBeVisible();
  await expect(page.locator('#play .tile')).toHaveCount(16);
});

test('private pages show access shells and the build serves metadata',async({page,request})=>{
  await page.route('**/*.neonauth.**',route=>route.abort());
  await page.goto('/admin/');
  await expect(page.locator('#dashboard')).toBeHidden();
  await page.goto('/cuenta/');
  await expect(page.getByRole('button',{name:'Recuperar contraseña'})).toBeVisible();
  const sitemap=await request.get('/sitemap.xml');
  expect((await sitemap.text()).match(/\/juegos\//g)).toHaveLength(fixtures.length);
  const game=await request.get('/juegos/sudoku/');
  expect(await game.text()).toContain('"@type":"VideoGame"');
});

test('account rejects an external return destination for an existing session',async({page})=>{
  let externalNavigations=0;
  await page.route('**/identity/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/identity/get-session')return route.fulfill({json:{
      user:{id:'fixture-player',email:'qa@example.invalid',emailVerified:true},
      session:{id:'fixture-session'},
    }});
    if(path==='/identity/token')return route.fulfill({json:{token:'fixture.player.token'}});
    return route.fulfill({status:404,json:{}});
  });
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    const responses={
      '/api/me':{id:'fixture-player',display_name:'QA',role:'player',avatar:'nova'},
      '/api/me/wallet':{balance:0},
      '/api/me/wallet/totals':{earned:0,spent:0},
      '/api/me/activity':{level:1,xp:0,finished:0,achievements:[]},
      '/api/me/daily':{credits:10,claimed:false,eligible:false},
    };
    return route.fulfill({json:responses[path] ?? []});
  });
  await page.route('https://evil.example/**',route=>{
    externalNavigations++;
    return route.fulfill({status:200,contentType:'text/html',body:'External navigation intercepted.'});
  });
  await page.goto('/cuenta/?returnTo=https%3A%2F%2Fevil.example%2F');
  await expect(page.locator('#signed-in')).toBeVisible();
  await expect(page).toHaveURL(/\/cuenta\/\?returnTo=/);
  expect(externalNavigations).toBe(0);
});

test('catalog counts a load only after first-party analytics consent',async({page})=>{
  // Keep traffic measurement local to this test, including against deployed builds.
  const measured=[];
  await page.route('**/api/activity/visit',async route=>{
    const payload=route.request().postDataJSON();
    if(payload.catalogViewId)measured.push(payload.catalogViewId);
    await route.fulfill({json:{recorded:true}});
  });
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:'export const session = async () => null;',
  }));
  await page.goto('/');
  await expect(page.locator('#games .tile').first()).toBeVisible();
  expect(measured).toHaveLength(0);
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Analítica').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('nexus-visitor'))).toBeTruthy();
  await expect.poll(()=>measured.length).toBe(1);
  await page.goto('/');
  await expect.poll(()=>measured.length).toBe(2);
  await page.reload();
  await expect.poll(()=>measured.length).toBe(3);
  expect(new Set(measured).size).toBe(3);
  await page.goto('/privacidad/');
  await page.getByRole('button',{name:'Configurar preferencias'}).click();
  await page.getByLabel('Analítica').uncheck();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await page.goto('/');
  await expect(page.locator('#games .tile').first()).toBeVisible();
  expect(measured).toHaveLength(3);
});

for (const [path,slotName] of [['/','home-feed'],['/juegos/2048/','module-display']]) {
  test('display consent rejection prevents provider requests on '+path,async({page})=>{
    let providerRequests=0;
    await routeApprovedHost(page);
    await page.route('**/nexus-auth.mjs',route=>route.fulfill({
      contentType:'text/javascript',body:'export const session=async()=>null;'
    }));
    await page.route('**/api/ads/display',route=>route.fulfill({json:{
      placement:{name:'home-feed',provider:'adsterra',units:{compact:'a'.repeat(32),wide:null}}
    }}));
    await page.route('https://bauval.org/**',route=>{
      providerRequests++;
      return route.abort();
    });
    await page.goto('http://games.nexodistrito.lat:3175'+path);
    await expect(page.locator('#nexo-consent-banner')).toBeVisible();
    await page.getByRole('button',{name:'Solo necesarias'}).click();
    await expect(page.locator('[data-ad-slot="'+slotName+'"]')).toHaveAttribute('data-ad-state','consent-denied');
    const promotion=page.locator('.game-page-promotion');
    await expect(promotion).toBeVisible();
    await expect(promotion.locator('img')).toBeVisible();
    expect((await promotion.boundingBox()).height).toBeLessThan(100);
    expect(providerRequests).toBe(0);
    expect(await page.evaluate(()=>{
      const cookie=document.cookie.split('; ').find(value=>value.startsWith('nexo_consent_v1='));
      return cookie?JSON.parse(decodeURIComponent(cookie.split('=').slice(1).join('='))).advertising:null;
    })).toBe(false);
  });
}

test('display acceptance exposes provider errors and revocation stops rendering',async({page})=>{
  await routeApprovedHost(page);
  await page.route('**/api/ads/display',route=>route.fulfill({json:{
    placement:{name:'home-feed',provider:'adsterra',units:{compact:'a'.repeat(32),wide:null}}
  }}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export const session=async()=>null; export const api=async()=>({ad_free:false});'
  }));
  await page.route('https://bauval.org/**',route=>route.abort());
  await page.goto('http://games.nexodistrito.lat:3175/');
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Publicidad y contenido de terceros').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  const slot=page.locator('[data-ad-slot="home-feed"]');
  await expect(slot).toHaveAttribute('data-ad-state','provider-script-error');
  await page.goto('http://games.nexodistrito.lat:3175/privacidad/');
  await page.getByRole('button',{name:'Configurar preferencias'}).click();
  await expect(page.getByLabel('Publicidad y contenido de terceros')).toBeChecked();
  await page.getByLabel('Publicidad y contenido de terceros').uncheck();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await page.goto('http://games.nexodistrito.lat:3175/');
  await expect(slot).toHaveAttribute('data-ad-state','consent-denied');
  await expect(slot).toBeHidden();
});

test('Adsterra loader without a final status leaves no blank banner',async({page,baseURL})=>{
  await routeApprovedHost(page);
  await page.route('**/api/ads/display',route=>route.fulfill({json:{
    placement:{name:'home-feed',provider:'adsterra',units:{compact:'a'.repeat(32),wide:null}}
  }}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export const session=async()=>null; export const api=async()=>({ad_free:false});',
  }));
  await page.route('**/adsterra-*.mjs',async route=>{
    const path=new URL(route.request().url()).pathname;
    const response=await route.fetch({url:new URL(path,baseURL).href});
    const body=(await response.text())
      .replace('https://bauval.org/22/${key}','data:text/javascript,void%200')
      .replace("parent.postMessage(frame ? 'nexus-adsterra-frame-mounted' : 'nexus-adsterra-no-banner-frame','*');",'');
    await route.fulfill({response,body});
  });
  await page.setViewportSize({width:360,height:780});
  await page.goto('http://games.nexodistrito.lat:3175/');
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Publicidad y contenido de terceros').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  const slot=page.locator('[data-ad-slot="home-feed"]');
  await expect(slot).toHaveAttribute('data-ad-state','provider-script-loaded');
  await expect(slot).toBeHidden();
  await expect(slot).toHaveAttribute('data-ad-state','provider-response-unconfirmed',{timeout:12000});
  await expect(slot).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
  expect(await slot.evaluate(node=>Boolean(node.compareDocumentPosition(document.getElementById('popular-shelf')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.unroute('**/adsterra-*.mjs');
  await page.route('https://bauval.org/**',route=>route.abort());
  const card=page.locator('#games .tile > a[href="/juegos/2048/"]');
  await page.evaluate(()=>{
    window.open=(url,target,features)=>{
      sessionStorage.setItem('test-game-ad',JSON.stringify({url,target,features}));
      return null;
    };
  });
  await card.click();
  await expect(page).toHaveURL(/\/juegos\/2048\/$/);
  expect(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('test-game-ad')))).toEqual({
    url:'https://araplhn.org/4/3658eebb52716bc6d4ec9a9966de9923',
    target:'_blank',features:'noopener,noreferrer',
  });
});

test('AdSense unfilled response is recorded without treating the slot as an impression',async({page})=>{
  await routeApprovedHost(page);
  await page.addInitScript(()=>{
    window.__tcfapi=(command,version,callback)=>{
      if(command==='addEventListener')callback({eventStatus:'tcloaded',gdprApplies:false,listenerId:1},true);
    };
  });
  await page.route('**/api/ads/display',route=>route.fulfill({json:{
    placement:{name:'home-feed',provider:'adsense',publisher:'ca-pub-1234567890123456',slot:'123'}
  }}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export const session=async()=>null; export const api=async()=>({ad_free:false});'
  }));
  await page.route('https://pagead2.googlesyndication.com/**',route=>route.fulfill({
    contentType:'text/javascript',
    body:"document.querySelector('.adsbygoogle')?.setAttribute('data-ad-status','unfilled');"
  }));
  await page.goto('http://games.nexodistrito.lat:3175/');
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Publicidad y contenido de terceros').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  const slot=page.locator('[data-ad-slot="home-feed"]');
  await expect(slot).toHaveAttribute('data-ad-state','provider-unfilled');
  await expect(slot).toBeHidden();
});

test('revoking advertising before AdSense loads prevents its delayed callback',async({page})=>{
  await routeApprovedHost(page);
  await page.addInitScript(()=>{
    window.__tcfapi=(command,version,callback)=>{
      if(command==='addEventListener')callback({eventStatus:'tcloaded',gdprApplies:false,listenerId:1},true);
    };
    window.__adPushes=0;
    window.adsbygoogle={push:()=>{window.__adPushes++;}};
    const append=HTMLHeadElement.prototype.append;
    HTMLHeadElement.prototype.append=function(...nodes){
      for(const node of nodes) {
        if(node instanceof HTMLScriptElement && node.src.includes('adsbygoogle.js'))
          window.__pendingAdsCallback=node.onload;
      }
      return append.apply(this,nodes);
    };
  });
  await page.route('**/api/ads/display',route=>route.fulfill({json:{
    placement:{name:'home-feed',provider:'adsense',publisher:'ca-pub-1234567890123456',slot:'123'}
  }}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export const session=async()=>null; export const api=async()=>({ad_free:false});'
  }));
  let releaseScript;
  let resolveRequest;
  const scriptRequested=new Promise(resolve=>{resolveRequest=resolve;});
  await page.route('https://pagead2.googlesyndication.com/**',route=>{
    resolveRequest();
    return new Promise(resolve=>{
      releaseScript=async()=>{
        await route.fulfill({contentType:'text/javascript',body:''});
        resolve();
      };
    });
  });
  await page.goto('http://games.nexodistrito.lat:3175/');
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Publicidad y contenido de terceros').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await scriptRequested;
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Publicidad y contenido de terceros').uncheck();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  await page.evaluate(()=>window.__pendingAdsCallback());
  expect(await page.evaluate(()=>window.__adPushes)).toBe(0);
  await releaseScript();
});

test('accounts with the ad-free benefit never load an ad provider',async({page})=>{
  let providerRequests=0;
  await routeApprovedHost(page);
  await page.route('**/api/ads/display',route=>route.fulfill({json:{
    placement:{name:'home-feed',provider:'adsterra',units:{compact:'a'.repeat(32),wide:null}}
  }}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export const session=async()=>({id:"member"}); export const api=async()=>({ad_free:true});'
  }));
  await page.route('https://bauval.org/**',route=>{
    providerRequests++;
    return route.abort();
  });
  await page.goto('http://games.nexodistrito.lat:3175/');
  await page.evaluate(()=>window.nexoConsent.openSettings());
  await page.getByLabel('Publicidad y contenido de terceros').check();
  await page.getByRole('button',{name:'Guardar preferencias'}).click();
  const slot=page.locator('[data-ad-slot="home-feed"]');
  await expect(slot).toHaveAttribute('data-ad-state','adfree-excluded');
  await expect(slot).toBeHidden();
  await expect(page.locator('.game-page-promotion')).toBeHidden();
  expect(providerRequests).toBe(0);
});

test('account saves its display name while an unrelated wallet request fails',async({page})=>{
  const user={id:'fixture-player',email:'qa@example.invalid',name:'Fixture',emailVerified:true};
  let displayName='Nombre anterior';
  let updates=0;
  await page.route('**/identity/**',route=>{
    const pathname=new URL(route.request().url()).pathname;
    if(pathname==='/identity/get-session')return route.fulfill({json:{user,session:{id:'fixture-session'}}});
    if(pathname==='/identity/token')return route.fulfill({json:{token:'fixture.player.token'}});
    return route.fulfill({status:404,json:{}});
  });
  await page.route('**/api/**',async route=>{
    const request=route.request();
    const path=new URL(request.url()).pathname;
    if(path==='/api/me'){
      expect(request.headers().authorization).toBe('Bearer fixture.player.token');
      if(request.method()==='PATCH'){
        displayName=request.postDataJSON().displayName;
        updates++;
      }
      return route.fulfill({json:{id:'fixture-player',display_name:displayName,role:'player',avatar:'nova'}});
    }
    if(path==='/api/me/wallet')return route.fulfill({status:503,json:{error:'service_error'}});
    return route.fulfill({json:[]});
  });
  await page.goto('/cuenta/');
  const name=page.getByLabel('Nombre visible');
  await expect(name).toHaveValue('Nombre anterior');
  await expect(page.locator('#status')).toHaveText('No se pudo completar la solicitud.');
  await name.fill('  Jugador Nexus  ');
  await page.getByRole('button',{name:'Guardar nombre'}).click();
  await expect(page.locator('#status')).toHaveText('Nombre guardado.');
  await expect(name).toHaveValue('Jugador Nexus');
  await page.reload();
  await expect(name).toHaveValue('Jugador Nexus');
  await expect(page.getByRole('button',{name:'Cerrar sesión'})).toBeVisible();
  expect(updates).toBe(1);
});

test('catalog shows distinct covers and gives a game without artwork its own placeholder',async({page})=>{
  test.skip(Boolean(process.env.NEXUS_TEST_URL), 'Uses a test catalog with a duplicate entry and one title without artwork.');
  const extra={slug:'demo-nexus',title:'Demo Nexus',description:'Juego de prueba',category:'arcade',url:'/juegos/demo-nexus/'};
  await page.route('**/api/games',route=>route.fulfill({json:[...fixtures,fixtures[0],extra]}));
  await page.addInitScript(()=>localStorage.setItem('nexus-history',JSON.stringify(['2048'])));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('#games .tile')).toHaveCount(fixtures.length+1);
  await expect(page.locator('#games .tile-placeholder')).toHaveText('DN');
  await expect(page.locator('#related a')).toHaveCount(4);
  await expect(page.locator('#related img')).toHaveCount(0);
  const images=page.locator('#games .tile img');
  const paths=await images.evaluateAll(items=>items.map(image=>{image.loading='eager';return image.getAttribute('src')}));
  expect(new Set(paths).size).toBe(fixtures.length);
  expect(paths.every(path=>/^\/art\/[a-z0-9-]+-[a-f0-9]{12}\.webp$/.test(path))).toBe(true);
  await expect.poll(()=>images.evaluateAll(items=>items.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
});

test('the ranking module filters by game and link back to the same ranking from the game',async({page})=>{
  test.skip(Boolean(process.env.NEXUS_TEST_URL),'Uses fixture scores.');
  await page.route('**/api/games/*/scores',route=>{
    const slug=new URL(route.request().url()).pathname.split('/')[3];
    return route.fulfill({json:slug==='click-sprint'?[{display_name:'Jugador Sprint',score:'72'}]:[]});
  });
  await page.goto('/rankings/?juego=click-sprint');
  const filter=page.getByLabel('Juego',{exact:true});
  await expect(filter).toHaveValue('click-sprint');
  await expect(page.locator('#ranking-results')).toContainText('Jugador Sprint');
  await filter.selectOption('snake');
  await expect(page.locator('#ranking-results')).toHaveText('Aún no hay puntuaciones verificadas.');
  await page.goto('/juegos/click-sprint/');
  await expect(page.locator('.game-ranking')).toContainText('Jugador Sprint');
  await expect(page.getByRole('link',{name:'Ver ranking completo'})).toHaveAttribute('href','/rankings/?juego=click-sprint');
});

test('daily missions show the recorded reward and link to the game and wallet',async({page})=>{
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:`
      export async function session(){ return {id:'fixture'}; }
      export async function api(path){
        if(path!=='/me/daily/missions')throw new Error('Unexpected request');
        return {day:'2026-12-06',missions:[
          {game:'click-sprint',title:'Click Sprint',score:20,credits:5,progress:21,credited:true},
          {game:'snake',title:'Snake',score:3,credits:5,progress:0,credited:false},
          {game:'2048',title:'2048 Evolution',score:128,credits:6,progress:16,credited:false},
        ]};
      }
    `,
  }));
  await page.goto('/desafio/');
  const board = page.getByRole('region',{name:'Misiones de hoy'});
  await expect(board.getByRole('article')).toHaveCount(3);
  await expect(board.getByText('Recompensa acreditada · +5 NC')).toBeVisible();
  await expect(board.getByRole('link',{name:'Jugar'}).first()).toHaveAttribute('href','/juegos/click-sprint/');
  await expect(page.getByRole('link',{name:'Nexus Wallet',exact:true})).toBeVisible();
});

test('NexoDistrito home offers five destinations without mobile overflow',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/inicio/');
  await expect(page.getByRole('heading',{name:'NexoDistrito',exact:true})).toBeVisible();
  const links=page.getByRole('navigation',{name:'Explora NexoDistrito'}).getByRole('link');
  expect(await links.evaluateAll(items=>items.map(item=>item.hostname))).toEqual([
    'games.nexodistrito.lat','anime.nexodistrito.lat','manga.nexodistrito.lat','news.nexodistrito.lat','wikigames.nexodistrito.lat',
  ]);
  const discovery=page.getByRole('region',{name:'Descubre algo para hoy'});
  const editorial=discovery.getByRole('link').filter({has:page.locator('h3')});
  await expect(editorial).toHaveCount(3);
  expect(await editorial.evaluateAll(items=>items.map(item=>item.href))).toEqual([
    'https://wikigames.nexodistrito.lat/wiki/gta-6/',
    'https://games.nexodistrito.lat/desafio/',
    'https://games.nexodistrito.lat/juegos/ajedrez-clasico/',
  ]);
  await expect(page.getByRole('link',{name:'Saltar al contenido'})).toHaveAttribute('href','#district-main');
  await expect(discovery.getByRole('heading',{name:'Guías de GTA VI'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('the account dashboard uses desktop width and fits on mobile',async({page})=>{
  await page.route('**/identity/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/identity/get-session')return route.fulfill({json:{
      user:{id:'fixture-player',email:'qa@example.invalid',emailVerified:true},
      session:{id:'fixture-session'}
    }});
    return route.fulfill({json:{token:'fixture.player.token'}});
  });
  const hoursAgo=hours=>new Date(Date.now()-hours*3_600_000).toISOString();
  const payloads={
    '/api/me':{display_name:'Jugador Nexus',avatar:'nova',role:'player'},
    '/api/me/purchases':[{item_slug:'avatar-orbit'}],
    '/api/me/wallet':{balance:'10'},
    '/api/me/wallet/transactions':[{amount:'10',created_at:'2026-12-07T12:00:00Z'}],
    '/api/me/wallet/totals':{earned:'10',spent:'0'},
    '/api/me/activity':{level:1,xp:60,finished:6,achievements:['Exploración']},
    '/api/me/sessions':[
      {game_slug:'click-sprint',started_at:hoursAgo(3),ended_at:hoursAgo(2)},
      {game_slug:'click-sprint',started_at:hoursAgo(1),ended_at:null},
      {game_slug:'2048',started_at:hoursAgo(73),ended_at:hoursAgo(72)}],
    '/api/me/scores':[
      {game_slug:'click-sprint',score:'100',verified:true,created_at:hoursAgo(2)},
      {game_slug:'click-sprint',score:'60',verified:false,created_at:hoursAgo(1)}],
    '/api/me/daily':{credits:10,eligible:true,claimed:false},
  };
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/me/avatar'){
      expect(route.request().method()).toBe('PUT');
      const {avatar}=route.request().postDataJSON();
      expect(avatar).toBe('orbit');
      payloads['/api/me'].avatar=avatar;
      return route.fulfill({json:{avatar}});
    }
    if(path==='/api/me/daily/claim')payloads['/api/me/daily'].claimed=true;
    return route.fulfill({json:payloads[path]??[]});
  });

  await page.setViewportSize({width:1556,height:937});
  await page.goto('/cuenta/');
  await expect(page.locator('#balance')).toHaveText('10 NC');
  await expect(page.locator('#sessions')).toContainText('Click Sprint');
  await expect(page.locator('#scores')).toContainText('60 pts');
  await expect(page.locator('#sessions li')).toHaveCount(1);
  await expect(page.locator('#scores li')).toHaveCount(1);
  await expect(page.locator('#sessions')).toBeHidden();
  await page.locator('#sessions-panel summary').click();
  await page.locator('#sessions-state').selectOption('finished');
  await expect(page.locator('#sessions')).toHaveText('No hay resultados para estos filtros.');
  await page.locator('#sessions-state').selectOption('open');
  await page.locator('#sessions-game').selectOption('click-sprint');
  await expect(page.locator('#sessions')).toContainText('Sin cierre');
  await page.locator('#sessions-panel summary').click();
  await expect(page.locator('#activity-xp')).toHaveText('60 XP');
  const heading=await page.getByRole('heading',{name:'Mi espacio Nexus'}).boundingBox();
  const header=await page.locator('header').boundingBox();
  expect(heading.y).toBeGreaterThanOrEqual(header.y+header.height);
  expect((await page.locator('.account-grid').boundingBox()).width).toBeGreaterThan(1350);
  expect((await page.locator('.account-activity').boundingBox()).width)
    .toBeGreaterThan((await page.locator('.account-profile').boundingBox()).width);

  for(const width of [768, 390, 320]){
    await page.setViewportSize({width,height:760});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  const openAvatar=page.getByRole('button',{name:'Cambiar avatar'});
  await openAvatar.click();
  const picker=page.getByRole('dialog',{name:'Elige tu avatar'});
  await picker.getByRole('button',{name:'Cometa',exact:true}).click();
  await expect(picker.getByRole('link',{name:'Ver avatares en la tienda'})).toHaveAttribute('href','/tienda/?categoria=avatar');
  await expect(picker.getByRole('button',{name:'Equipar avatar'})).toBeHidden();
  await picker.getByRole('button',{name:'Órbita',exact:true}).click();
  await expect(page.locator('#avatar-preview')).toHaveJSProperty('naturalWidth',256);
  await picker.getByRole('button',{name:'Equipar avatar'}).click();
  await expect(page.locator('#avatar-feedback')).toHaveText('Órbita equipado.');
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
  await expect(openAvatar).toBeFocused();
  await expect(page.locator('#avatar-image')).toHaveAttribute('src','/art/avatars/orbit.webp');
  await page.getByRole('button',{name:'Reclamar recompensa diaria'}).click();
  await expect(page.locator('#mission')).toHaveText('Recompensa diaria acreditada.');
  await expect(page.locator('#mission-reward')).toBeHidden();
  await page.goto('/');
  const accountMenu=page.locator('[data-nexo-account]');
  await expect(accountMenu.locator('summary')).toHaveText('Mi cuenta');
  await accountMenu.locator('summary').click();
  await expect(accountMenu.getByRole('link',{name:'Abrir mi cuenta'}))
    .toHaveAttribute('href',new URL('/cuenta/',page.url()).href);
  await expect(accountMenu.getByRole('button',{name:'Cerrar sesión'})).toBeVisible();
});

test('discovery shows cover links and measured popularity without crowding mobile',async({page})=>{
  await page.route('**/api/games',route=>route.fulfill({json:fixtures}));
  await page.route('**/api/activity/popular',route=>route.fulfill({json:[
    {game_slug:'2048',plays:2},{game_slug:'chess-pro',plays:7}
  ]}));
  await page.addInitScript(()=>localStorage.setItem('nexus-history',JSON.stringify(['2048'])));
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  await expect(page.locator('#continue-games a')).toHaveAttribute('href','/juegos/2048/');
  await expect(page.locator('#popular-games a').first()).toHaveAttribute('href','/juegos/chess-pro/');
  await expect(page.locator('#spotlight-games a')).toHaveCount(4);
  await expect(page.locator('#spotlight-games a').first()).toHaveAttribute('href','/juegos/chess-pro/');
  for(const width of [850, 390, 320]){
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await page.getByRole('button',{name:'Ver todos →',exact:true}).click();
  await expect(page.locator('#list-title')).toHaveText('Juegos populares');
  await expect(page.locator('#spotlight')).toBeHidden();
  await expect(page.locator('#games .tile')).toHaveCount(2);
});

test('multiplayer, rankings and daily challenge use the desktop width and fit narrow screens',async({page})=>{
  for(const path of ['/multiplayer/','/rankings/','/desafio/']){
    await page.setViewportSize({width:1440,height:900});
    await page.goto(path);
    await expect(page.locator('.hub-hero h1')).toBeVisible();
    expect((await page.locator('.hub-main').boundingBox()).width).toBe(1440);
    if(path!=='/desafio/'){
      const sidebar=await page.locator('.hub-side').boundingBox();
      const primary=await page.locator('.hub-layout > :first-child').boundingBox();
      expect(sidebar.x).toBeGreaterThan(primary.x+primary.width);
    }else await expect(page.locator('.mission-board')).toBeAttached();
    await expect(page.locator('[data-ad-slot="module-display"]')).toBeHidden();
    for(const width of [768,390,320]){
      await page.setViewportSize({width,height:850});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
  }
});

test('creator links appear in the discovery grid and the sidebar radio starts on request',async({page})=>{
  const samples=8000*6;
  const audio=Buffer.alloc(44+samples*2);
  audio.write('RIFF',0);audio.writeUInt32LE(audio.length-8,4);
  audio.write('WAVEfmt ',8);audio.writeUInt32LE(16,16);
  audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22);
  audio.writeUInt32LE(8000,24);audio.writeUInt32LE(16000,28);
  audio.writeUInt16LE(2,32);audio.writeUInt16LE(16,34);
  audio.write('data',36);audio.writeUInt32LE(samples*2,40);
  let requests=0;
  await page.route('https://listen.moe/stream',route=>{
    requests++;
    return route.fulfill({contentType:'audio/wav',body:audio});
  });

  await page.goto('/');
  const card=page.locator('#games .creator-tile');
  await expect(card.getByRole('navigation')).toBeVisible();
  await expect(card.getByRole('link')).toHaveCount(5);
  await expect(card.getByRole('link',{name:'Twitch'})).toHaveAttribute('target','_blank');
  await expect(card.getByRole('img')).toHaveAttribute('src','/art/shami-gameplays.webp');
  const radio=page.locator('.sidebar-radio');
  await expect(radio.getByRole('button',{name:'Escuchar'})).toBeVisible();
  expect(requests).toBe(0);
  await radio.getByRole('button',{name:'Escuchar'}).click();
  await expect(radio.getByRole('status')).toHaveText('Escuchando en directo');
  await radio.getByRole('button',{name:'Pausar'}).click();
  await expect(radio.getByRole('button',{name:'Escuchar'})).toBeVisible();
  expect(requests).toBeGreaterThan(0);

  await page.getByRole('searchbox').fill('2048');
  await expect(card).toHaveCount(0);
});

test('the community chat keeps the Discord invite and loads WidgetBot on demand',async({page})=>{
  let loads=0;
  await page.route('https://cdn.jsdelivr.net/npm/@widgetbot/crate@3',route=>{
    loads++;
    return route.fulfill({contentType:'application/javascript',body:`window.Crate=class {
      constructor(settings){window.widgetBotTest=settings.server;}
      toggle(open){window.widgetBotOpen=open;}
    };`});
  });
  await page.goto('/');
  await page.locator('summary').filter({hasText:'Tu biblioteca'}).click();
  await page.getByRole('link',{name:'Chat de Discord'}).click();
  await expect(page.getByRole('heading',{name:'Chat de Shami Gameplays'})).toBeVisible();
  const invite=page.getByRole('link',{name:'Unirme al servidor'});
  await expect(invite).toHaveAttribute('href','https://discord.gg/dbwNFsJK3');
  expect(loads).toBe(0);
  await page.setViewportSize({width:320,height:780});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button',{name:'Abrir chat aquí'}).click();
  await expect.poll(()=>page.evaluate(()=>[window.widgetBotTest,window.widgetBotOpen])).toEqual(['625524813972111361',true]);
  await page.getByRole('button',{name:'Abrir chat aquí'}).click();
  expect(loads).toBe(1);
  await expect(invite).toBeVisible();
});

test('admin charts distinguish provider reports from game activity',async({page})=>{
  await page.route('**/identity/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/identity/get-session')return route.fulfill({json:{user:{id:'fixture-admin'},session:{id:'admin-session'}}});
    if(path==='/identity/token')return route.fulfill({json:{token:'fixture.admin.token'}});
    return route.fulfill({status:404,json:{}});
  });
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/me')return route.fulfill({json:{role:'admin'}});
    if(path==='/api/admin/monetization')return route.fulfill({json:{
      display_ready:true,totals:{reported_days:0,catalog_views:18},games:[{title:'Click Sprint',starts:9,closes:6}],
    }});
    if(path==='/api/admin/monetization-reports')return route.fulfill({json:[]});
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin/');
  await page.getByLabel('Sección de administración').selectOption({label:'Monetización'});
  await expect(page.locator('.admin-chart')).toContainText('Click Sprint');
  await expect(page.locator('.admin-chart')).toContainText('9');
  await expect(page.getByText('Sin reportes',{exact:true}).first()).toBeVisible();
  await page.getByLabel('Sección de administración').selectOption({label:'Ingresos y costos'});
  await expect(page.locator('.admin-chart')).toContainText('Todavía no hay datos');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});

test('ShrinkMe mobile menu filters resources by edition and preserves the selection after generation',async({page})=>{
  await page.route('**/identity/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/identity/get-session')return route.fulfill({json:{user:{id:'fixture-admin'},session:{id:'admin-session'}}});
    if(path==='/identity/token')return route.fulfill({json:{token:'fixture.admin.token'}});
    return route.fulfill({status:404,json:{}});
  });
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/me')return route.fulfill({json:{role:'admin'}});
    if(path==='/api/admin/monetization')return route.fulfill({json:{display_ready:false,totals:{reported_days:0,catalog_views:0},games:[]}});
    if(path==='/api/admin/shrinkme')return route.fulfill({json:{configured:true,resources:[
      {slug:'anime-original',edition:'anime',ownership:'own',title:'Corto original',destination:'https://anime.nexodistrito.lat/ficha/frecuencia-cero',shortUrl:'https://shrinki.cc/old'},
      {slug:'manga-original',edition:'manga',ownership:'own',title:'Manga original',destination:'https://manga.nexodistrito.lat/ficha/frecuencia-cero',shortUrl:null},
    ]}});
    if(path==='/api/admin/shrinkme/resources' && route.request().method()==='POST'){
      expect(route.request().postDataJSON()).toMatchObject({edition:'manga',ownership:'third-party',authorized:true});
      return route.fulfill({json:{slug:'editor',edition:'manga',ownership:'third-party',title:'Edición externa',destination:'https://mangaplus.shueisha.co.jp/titles/100020',shortUrl:null}});
    }
    if(path==='/api/admin/shrinkme/manga-original' && route.request().method()==='POST')
      return route.fulfill({json:{shortUrl:'https://shrinki.cc/generated'}});
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin/');
  const nav=page.getByLabel('Sección de administración');
  await nav.selectOption({label:'ShrinkMe'});
  await expect(page.locator('#tabs')).toBeHidden();
  const edition=page.getByLabel('1. Edición');
  const resource=page.getByLabel('2. Recurso');
  await expect(resource).toBeDisabled();
  await edition.selectOption('anime');
  await expect(resource.locator('option')).toHaveCount(2);
  await resource.selectOption('anime-original');
  await expect(page.getByLabel('Enlace corto')).toHaveValue('https://shrinki.cc/old');
  await edition.selectOption('manga');
  await expect(resource.locator('option')).toHaveText(['Elige un recurso','Manga original']);
  await resource.selectOption('manga-original');
  await page.getByRole('button',{name:'Generar enlace'}).click();
  await expect(page.getByLabel('Enlace corto')).toHaveValue('https://shrinki.cc/generated');
  await expect(resource).toHaveValue('manga-original');
  await page.getByText('Importar un enlace',{exact:true}).click();
  await page.getByLabel('Título del recurso').fill('Edición externa');
  await page.getByLabel('URL de destino').fill('https://mangaplus.shueisha.co.jp/titles/100020');
  await page.getByLabel('Origen del recurso').selectOption('third-party');
  await page.getByLabel('Tengo autorización para monetizar este enlace.').check();
  await page.getByRole('button',{name:'Importar enlace'}).click();
  await expect(resource).toHaveValue('editor');
  await expect(page.getByRole('button',{name:'Generar enlace'})).toBeEnabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});
