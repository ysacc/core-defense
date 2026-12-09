import { test, expect } from '@playwright/test';

test.use({ viewport:{width:390,height:844}, hasTouch:true });
test.skip(process.env.NEXUS_PARTNER_FIXTURE!=='1','Requires a build with the synthetic Playgama catalog.');

test('a partner card opens on the first tap and preserves attribution and fullscreen',async({page})=>{
  const url='https://playgama.com/export/game/qa-playgama?clid=affiliate-fixture';
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:`
    <button onclick="this.textContent='Toque recibido'">Jugar</button>`}));
  await page.goto('/');
  await page.locator('#games .tile').getByRole('link',{name:/Juego asociado QA/}).tap();
  await expect(page).toHaveURL(/\/colaboradores\/qa-playgama\//);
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
});
