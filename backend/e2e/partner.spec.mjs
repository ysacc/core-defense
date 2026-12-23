import { test, expect } from '@playwright/test';

test.use({ viewport:{width:390,height:844}, hasTouch:true });
test.skip(process.env.NEXUS_PARTNER_FIXTURE!=='1','Requires a build with the synthetic Playgama catalog.');

test('catalog cards display the genre only, without provider badges',async({page})=>{
  // No requests to actual advertising or game providers during the check.
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='127.0.0.1' && url.hostname!=='localhost')return route.abort();
    return route.continue();
  });
  await page.route('**/identity/get-session',route=>route.fulfill({status:401,json:{}}));
  await page.goto('/');
  await page.getByRole('button',{name:'Solo necesarias'}).click();
  const search=page.getByRole('searchbox');
  for(const [title,genre] of [['Blocky Run','Arcade'],['Mahjong Classic','Lógica']]){
    await search.fill(title);
    const card=page.locator('#games .tile').filter({has:page.getByRole('heading',{name:title,exact:true})});
    await expect(card.locator('.tile-copy small')).toHaveText(genre);
    await expect(card.locator('a')).toHaveAttribute('href',/\/colaboradores\//);
    await expect(card.getByRole('button',{name:'Favorito: '+title})).toBeVisible();
  }
  await page.goto('/colaboradores/');
  const badges=page.locator('.partner-card-copy > span:first-child');
  await expect(badges.first()).toBeVisible();
  expect(await badges.allTextContents()).not.toContain('Playgama');
  expect(await badges.allTextContents()).not.toContain('GameMonetize');
  expect(await badges.allTextContents()).toContain('Arcade');
});

test('a partner card opens on the first tap and preserves attribution and fullscreen',async({page})=>{
  const url='https://playgama.com/export/game/qa-playgama?clid=affiliate-fixture';
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:`
    <button onclick="this.textContent='Toque recibido'">Jugar</button>`}));
  await page.route('**/identity/get-session',route=>route.fulfill({status:401,json:{}}));
  await page.goto('/colaboradores/');
  await page.getByRole('button',{name:'Solo necesarias'}).click();
  await page.locator('.partner-list').getByRole('link',{name:/Juego asociado QA/}).tap();
  await expect(page).toHaveURL(/\/colaboradores\/qa-playgama\//);
  await expect(page.locator('#partner-frame iframe')).toHaveCount(0);
  await page.locator('#partner-load').click();
  const consent=page.getByRole('dialog',{name:'Cargar juego externo'});
  await consent.getByRole('button',{name:'Cargar juego'}).click();
  expect(await page.evaluate(()=>window.nexoConsent.current())).toEqual({analytics:false,advertising:true});
  await expect(page.locator('.partner-site-header [data-nexo-account] a')).toBeVisible();
  await expect(page.locator('.partner-site-header [data-nexo-cookie-settings]')).toBeHidden();
  await expect(page.locator('.partner-toolbar [data-nexo-account],.partner-toolbar [data-nexo-cookie-settings]')).toHaveCount(0);
  const iframe=page.locator('#partner-frame iframe');
  await expect(iframe).toHaveAttribute('src',url);
  await expect(iframe).toHaveAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');
  await expect(page.getByText('Juego integrado y atribuido a Playgama.',{exact:true})).toBeVisible();
  await expect(page.locator('.partner-provider,.partner-privacy,noscript a')).toHaveCount(0);
  await expect(page.getByRole('link',{name:/Privacidad|Abrir en Playgama|Jugar en Playgama/})).toHaveCount(0);
  await expect(page.locator('a[href*="playgama.com"]')).toHaveCount(0);
  const outsideDomainLinks=await page.locator('a').evaluateAll(anchors=>anchors.map(anchor=>anchor.href).filter(href=>{
    const {hostname}=new URL(href,location.href);
    return hostname!==location.hostname && hostname!=='nexodistrito.lat' && !hostname.endsWith('.nexodistrito.lat');
  }));
  expect(outsideDomainLinks).toEqual([]);
  await iframe.contentFrame().getByRole('button',{name:'Jugar'}).tap();
  await expect(iframe.contentFrame().getByRole('button',{name:'Toque recibido'})).toBeVisible();
  const fullscreen=page.locator('#partner-fullscreen');
  await fullscreen.tap();
  await expect(fullscreen).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button',{name:'Salir de pantalla completa'}).tap();
  await expect(fullscreen).toHaveAttribute('aria-pressed','false');
  for (const viewport of [{width:1280,height:720},{width:1440,height:900}]) {
    await page.setViewportSize(viewport);
    const titleBox=await page.locator('.partner-toolbar h1').boundingBox();
    const stageBox=await page.locator('.partner-stage').boundingBox();
    expect(titleBox.width).toBeGreaterThan(300);
    expect(stageBox.width).toBeGreaterThan(viewport.width*.65);
    await expect(page.locator('.partner-game-description')).toBeVisible();
    await expect(page.getByRole('heading',{name:'Juegos relacionados'})).toBeVisible();
    expect(await page.locator('.partner-toolbar').locator('[data-nexo-account],[data-nexo-cookie-settings]').count()).toBe(0);
  }
});
