import {test,expect} from '@playwright/test';
import {robloxGames} from '../../roblox/catalog.mjs';

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{document.cookie='nexo_consent_v1='+encodeURIComponent(JSON.stringify({version:1,analytics:false,advertising:false,updatedAt:new Date().toISOString()}))+'; Path=/; SameSite=Lax';});
  await page.route('**/identity/get-session',route=>route.fulfill({status:401,json:{}}));
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
    return route.fulfill({json:path==='/api/roblox' ? {games:robloxGames.map(game=>({...game,stats:{playing:0,visits:12,favorites:0,maxPlayers:50}})),updatedAt:new Date().toISOString()} : path==='/api/roblox/config' ? robloxGames.map((game,position)=>({slug:game.slug,published:true,promoted:true,position})) : []});
  });
});
for(const width of [390,1366]){
  test('Roblox catalog, age control, metadata and stats at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/roblox/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('.tile')).toHaveCount(5);
    await page.selectOption('#roblox-genre','Simulación');
    await expect(page.locator('.tile:visible')).toHaveCount(2);
    await page.goto('/roblox/rivals-arena/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('#roblox-play')).toBeHidden();
    await page.locator('#roblox-age').check();
    await expect(page.locator('#roblox-play')).toHaveAttribute('href',robloxGames[0].playUrl);
    await expect(page.locator('#roblox-play')).toBeVisible();
    await page.locator('#roblox-age').uncheck();
    await expect(page.locator('#roblox-play')).toBeHidden();
    await expect(page.locator('[data-stat="playing"]')).toHaveText('0');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://games.nexodistrito.lat/roblox/rivals-arena/');
    expect(await page.locator('script[type="application/ld+json"]').first().textContent()).toContain('VideoGame');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}
test('global search and platform combine with genre and carousel links',async({page})=>{
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await page.locator('#search').fill('roblox');
  await expect(page.locator('#games .tile')).toHaveCount(5);
  await page.locator('#search').clear();
  await page.selectOption('#platform','roblox');
  await expect(page.locator('#games .tile')).toHaveCount(5);
  await page.locator('#categories').getByRole('button',{name:'Simulación',exact:true}).click();
  await expect(page.locator('#games .tile')).toHaveCount(2);
  await expect(page.locator('.roblox-nav')).toHaveAttribute('href','/roblox/');
  await page.selectOption('#platform','');
  await page.locator('#categories').getByRole('button',{name:'Todos los juegos',exact:true}).click();
  await expect(page.locator('#feature .play-link')).toHaveAttribute('href',robloxGames[0].url);
});
test('Home promotion appears between portals and NexoTV with pause control',async({page})=>{
  await page.goto('/inicio/index.html',{waitUntil:'domcontentloaded'});
  const banner=page.locator('[data-roblox-promo]');
  await expect(banner).toBeVisible();
  await expect(banner.locator('[data-promo-link]')).toHaveAttribute('href','https://games.nexodistrito.lat'+robloxGames[0].url);
  const order=await page.evaluate(()=>{
    const banner=document.querySelector('[data-roblox-promo]');
    return Boolean(document.querySelector('.district-grid').compareDocumentPosition(banner)&Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(banner.compareDocumentPosition(document.querySelector('.district-tv'))&Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(order).toBe(true);
  await banner.locator('button').click();
  await expect(banner.locator('button')).toHaveAttribute('aria-pressed','true');
});

