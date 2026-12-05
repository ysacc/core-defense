import { test, expect } from '@playwright/test';
import offline from '../../catalog-data.mjs';

const fixtures=offline.map(game=>({slug:game.id,title:game.title,description:game.desc,category:'arcade',url:game.url}));
test.beforeEach(async({page})=>{
  if(process.env.NEXUS_TEST_URL)return;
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
  await page.getByRole('button',{name:'Favoritos',exact:true}).click();
  await expect(page.locator('#games .tile')).toHaveCount(1);
  await page.locator('#games .tile a').click();
  await expect(page).toHaveURL(/\/juegos\/2048/);
  await expect(page.locator('.nexus-game-tools')).toBeVisible();
  await page.goto('/');
  await page.getByRole('button',{name:'Historial',exact:true}).click();
  await expect(page.locator('#games .tile')).toHaveCount(1);
  await page.getByRole('button',{name:'Cambiar tema'}).click();
  await expect(page.locator('body')).toHaveClass(/light/);
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/light/);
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
      await expect(page.getByRole('button',{name:'Historial',exact:true})).toBeVisible();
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
  await expect(page.locator('#games .tile')).toHaveCount(fixtures.length);
  expect(measured).toHaveLength(0);
  await page.goto('/privacidad/');
  await page.locator('#analytics-consent').check();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('nexus-visitor'))).toBeTruthy();
  await page.goto('/');
  await expect.poll(()=>measured.length).toBe(1);
  await page.reload();
  await expect.poll(()=>measured.length).toBe(2);
  expect(measured[0]).not.toBe(measured[1]);
  await page.goto('/privacidad/');
  await page.locator('#analytics-consent').uncheck();
  await page.goto('/');
  await expect(page.locator('#games .tile')).toHaveCount(fixtures.length);
  expect(measured).toHaveLength(2);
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
