import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route('**/identity/get-session',route=>route.fulfill({
    status:401,contentType:'application/json',body:'{}',
  }));
});

test('store previews a skin, debits the wallet, and equips it from the collection',async({page})=>{
  let purchased=false, skin='classic';
  await page.route('**/api/shop',route=>route.fulfill({json:[
    {slug:'skin-chess-ember',title:'Tablero Brasa',kind:'theme',price:55,available:true,description:'Cambia el color de tu tablero.'},
    {slug:'adfree-display',title:'Nexus sin anuncios',kind:'badge',price:500,available:false,description:'Pase sin anuncios display.'},
  ]}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
      export async function session(){return {id:'fixture'};}
      export async function api(path,options={}){
        const res=await fetch('/api'+path,{method:options.method,body:JSON.stringify(options.body)});
        return res.json();
      }
    `,
  }));
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/shop')return route.fallback();
    if(path==='/api/me/wallet')return route.fulfill({json:{balance:purchased?'25':'80'}});
    if(path==='/api/me/purchases')return route.fulfill({json:purchased?[{item_slug:'skin-chess-ember'}]:[]});
    if(path==='/api/me')return route.fulfill({json:{chess_skin:skin,avatar:'nova'}});
    if(path==='/api/shop/skin-chess-ember/purchase'){purchased=true;return route.fulfill({json:{transaction_id:'fixture'}})}
    if(path==='/api/me/appearance'){skin=route.request().postDataJSON().chessSkin;return route.fulfill({json:{chess_skin:skin}})}
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/tienda/');
  await expect(page.locator('#store-balance')).toHaveText('80 NC');
  await expect(page.getByRole('heading',{name:'Nexus sin anuncios'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Beneficios'})).toBeHidden();
  await page.getByRole('button',{name:'Skins'}).click();
  await expect(page.getByRole('heading',{name:'Nexus sin anuncios'})).toHaveCount(0);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Comprar · 55 NC'}).click();
  await expect(page.locator('#store-balance')).toHaveText('25 NC');
  await page.getByRole('button',{name:'Mi colección'}).click();
  await page.getByRole('button',{name:'Equipar'}).click();
  await expect(page.getByRole('button',{name:'Equipado'})).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('Tablero Brasa equipado.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('owned upgrades change the chess board and unlock practice without updating the leaderboard record',async({page})=>{
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
      export async function session(){return {id:'fixture'};}
      export async function api(path){
        if(path==='/me')return {chess_skin:'ember'};
        if(path==='/me/purchases')return [{item_slug:'click-practice'}];
        return {};
      }
    `,
  }));
  await page.goto('/juegos/ajedrez-clasico/');
  await expect(page.locator('body')).toHaveAttribute('data-chess-skin','ember');
  await page.clock.install();
  await page.goto('/juegos/click-sprint/');
  await page.getByRole('button',{name:'Practicar 20 s'}).click();
  await page.getByRole('button',{name:'Toca o haz clic aquí'}).click();
  await page.clock.fastForward(20100);
  await expect(page.locator('#status')).toContainText('Práctica: 1 clic en 20 s.');
  await expect(page.locator('#best')).toHaveText('0');
  expect(await page.evaluate(()=>localStorage.getItem('nexus-best-click-sprint'))).toBeNull();
});

test('the full-body pilot can preview, buy, equip and restore a suit',async({page})=>{
  let owned=false, skin='cadete';
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({contentType:'text/javascript',body:`
    export async function session(){return {id:'fixture'};}
    export async function api(path,options={}) {
      return (await fetch('/api'+path,{method:options.method,body:JSON.stringify(options.body)})).json();
    }`}));
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/shop')return route.fulfill({json:[{slug:'pilot-neon',kind:'avatar',price:20,title:'Neón nocturno',description:'Traje con visor fucsia.'}]});
    if(path==='/api/me')return route.fulfill({json:{pilot_skin:skin}});
    if(path==='/api/me/purchases')return route.fulfill({json:owned ? [{item_slug:'pilot-neon'}] : []});
    if(path==='/api/me/wallet')return route.fulfill({json:{balance:owned?'30':'50'}});
    if(path==='/api/shop/pilot-neon/purchase'){owned=true;return route.fulfill({json:{transaction_id:'fixture'}});}
    if(path==='/api/me/pilot'){skin=route.request().postDataJSON().skin;return route.fulfill({json:{pilot_skin:skin}});}
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:320,height:720});
  await page.goto('/tienda/?categoria=pilot');
  await expect(page.locator('#store-balance')).toHaveText('50 NC');
  await expect(page.getByRole('button',{name:'Trajes del piloto'})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.store-preview .pilot-figure')).toHaveAttribute('data-skin','neon');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Comprar · 20 NC'}).click();
  await expect(page.locator('#store-balance')).toHaveText('30 NC');
  await page.getByRole('button',{name:'Equipar',exact:true}).click();
  await expect(page.locator('#store-pilot .pilot-figure')).toHaveAttribute('data-skin','neon');
  await page.reload();
  await expect(page.locator('#store-pilot .pilot-figure')).toHaveAttribute('data-skin','neon');
  await page.getByRole('button',{name:'Equipar Cadete'}).click();
  await expect(page.locator('#store-pilot .pilot-figure')).toHaveAttribute('data-skin','cadete');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
