import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route('**/identity/get-session',route=>route.fulfill({
    status:401,contentType:'application/json',body:'{}',
  }));
});

test('admin sees the leading game and edits a daily report in dollars', async ({page}) => {
  const source = await readFile(new URL('../portal/admin.mjs', import.meta.url), 'utf8');
  await page.route('**/nexus-admin.mjs', route => route.fulfill({
    contentType:'text/javascript',
    body:source.replace(/^import[^\n]+/, `
      const session=async()=>true;
      const api=async(path,options={})=>fetch('/api'+path,{
        method:options.method,body:JSON.stringify(options.body)
      }).then(res=>res.json());
    `),
  }));
  let reports=[];
  await page.route('**/api/**', async route => {
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/me')return route.fulfill({json:{role:'admin'}});
    if(path==='/api/admin/monetization')return route.fulfill({json:{
      display_ready:false,
      totals:{reported_days:0,catalog_views:12},
      games:[{title:'Snake',starts:26,closes:10,average_seconds:34}],
    }});
    if(path==='/api/admin/adsterra-report')return route.fulfill({json:{
      configured:true,from:'2026-12-01',to:'2026-12-30',
      rows:[{date:'2026-12-20',impressions:9,clicks:0,revenue:.001}],
    }});
    if(path==='/api/admin/partner-traffic')return route.fulfill({json:[
      {provider:'playgama',game_slug:'rocket-race',launch_requests:2,frames_loaded:1,exits_before_load:1},
      {provider:'another',game_slug:'other-game',launch_requests:1,frames_loaded:1,exits_before_load:0},
    ]});
    if(path==='/api/admin/providers')return route.fulfill({json:[{name:'Otra red',approved:true}]});
    if(path==='/api/admin/district-traffic')return route.fulfill({json:[]});
    if(path==='/api/admin/monetization-reports')return route.fulfill({json:reports});
    if(path==='/api/ecosystem-admin/')return route.fulfill({json:{sites:[]}});
    const report=route.request().postDataJSON();
    expect(report).toEqual({revenue_cents:1234,cost_cents:200,ad_impressions:2500});
    reports=[{day:path.split('/').at(-1),...report}];
    return route.fulfill({json:reports[0]});
  });
  await page.goto('/admin/');
  await page.getByRole('button',{name:'Solo necesarias'}).click();
  await page.locator('#tabs').getByRole('button',{name:'Monetización',exact:true}).click();
  const sources=page.getByRole('group',{name:'Fuentes de monetización'});
  await expect(page.getByRole('figure',{name:'Impresiones diarias de Adsterra'})).toBeVisible();
  await sources.getByRole('button',{name:'Playgama',exact:true}).click();
  await expect(page.getByRole('cell',{name:'rocket-race'})).toBeVisible();
  await expect(page.getByRole('cell',{name:'other-game'})).toHaveCount(0);
  await expect(page.getByText(/Ingresos de Playgama pendientes/)).toBeVisible();
  await sources.getByRole('button',{name:'Otros proveedores'}).click();
  await expect(page.getByRole('cell',{name:'Otra red'})).toBeVisible();
  await sources.getByRole('button',{name:'Registros manuales'}).click();
  await expect(page.getByText('Snake encabeza', {exact:false})).toBeVisible();
  await expect(page.getByText('Revisa el tutorial', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Registrar ingresos y costos'}).click();
  await page.getByLabel('Ingresos estimados (USD)').fill('12.34');
  await page.getByLabel('Costos (USD)').fill('2');
  await page.getByLabel('Impresiones de anuncios').fill('2500');
  await page.getByRole('button',{name:'Crear'}).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await page.getByText('Consultar registros',{exact:true}).click();
  await expect(page.getByRole('cell',{name:'2500'})).toBeVisible();
  await page.getByRole('button',{name:'Editar'}).click();
  await expect(page.getByLabel('Ingresos estimados (USD)')).toHaveValue('12.34');
});

test('ecosystem dashboard groups site status and tools on desktop and mobile', async ({page}) => {
  await page.route('**/identity/get-session',route=>route.fulfill({json:{
    user:{id:'fixture-admin'},session:{id:'admin-session'},
  }}));
  await page.route('**/identity/token',route=>route.fulfill({json:{token:'fixture.admin.token'}}));
  await page.route('**/api/me',route=>route.fulfill({json:{role:'admin'}}));
  await page.route('**/api/ecosystem-admin/',route=>route.fulfill({json:{sites:[
    {name:'NexoDistrito',area:'Portada general',origin:'https://nexodistrito.lat',status:200},
    {name:'Manga',area:'Manga y manhwa',origin:'https://manga.nexodistrito.lat',status:503},
  ]}}));
  await page.route('**/api/admin/ads',route=>route.fulfill({json:[
    {slug:'home-feed',enabled:true,provider:'adsterra',external_id:'banner'},
    {slug:'home-sidebar',enabled:false,provider:null,external_id:null},
  ]}));
  await page.route('**/api/ads/display',route=>route.fulfill({json:{
    placement:{name:'home-feed',provider:'adsterra',units:{compact:'fixture',wide:'fixture'}},
  }}));
  await page.route('**/api/admin/district-traffic',route=>route.fulfill({json:[]}));
  await page.route('**/api/admin/monetization',route=>route.fulfill({json:{totals:{reported_days:0}}}));
  await page.setViewportSize({width:1280,height:800});
  await page.goto('/admin/');
  await expect(page.getByRole('heading',{name:'Estado del ecosistema'})).toBeVisible();
  await expect(page.getByText('1 de 2 sitios responden')).toBeVisible();
  await expect(page.getByText('HTTP 503')).toBeVisible();
  await page.locator('#tabs summary').filter({hasText:'Publicidad e integraciones'}).click();
  await page.locator('#tabs').getByRole('button',{name:'Publicidad',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Publicidad',exact:true})).toBeVisible();
  await expect(page.getByRole('cell',{name:'468 × 60 y 300 × 250'})).toBeVisible();
  await page.getByText('Ubicaciones reservadas (1)',{exact:true}).click();
  await expect(page.getByRole('cell',{name:'home-sidebar'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Editar'})).toHaveCount(1);
  await page.getByRole('button',{name:'Editar'}).click();
  await expect(page.getByLabel('ID del bloque (opcional)')).toHaveValue('banner');
  await page.setViewportSize({width:320,height:720});
  await page.getByLabel('Sección de administración').selectOption({label:'Estado del ecosistema'});
  await expect(page.getByRole('link',{name:'Abrir Manga en otra pestaña'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test('30-day advertising report fits the admin viewport and pages daily records', async ({page}) => {
  await page.route('**/identity/get-session',route=>route.fulfill({json:{
    user:{id:'fixture-admin'},session:{id:'admin-session'},
  }}));
  await page.route('**/identity/token',route=>route.fulfill({json:{token:'fixture.admin.token'}}));
  await page.route('**/api/me',route=>route.fulfill({json:{role:'admin'}}));
  await page.route('**/api/ecosystem-admin/',route=>route.fulfill({json:{sites:[]}}));
  await page.route('**/api/admin/district-traffic',route=>route.fulfill({json:[]}));
  await page.route('**/api/admin/monetization',route=>route.fulfill({json:{totals:{reported_days:0}}}));
  const rows=Array.from({length:30},(_,index)=>({
    date:'2026-11-'+String(30-index).padStart(2,'0'),impressions:100,clicks:2,revenue:1.25,
  }));
  await page.route('**/api/admin/adsterra-report',route=>route.fulfill({json:{
    configured:true,from:'2026-11-01',to:'2026-11-30',rows,
    domains:[{site:'Anime',impressions:3,clicks:0,revenue:.001}],
    placements:[{site:'Anime',name:'Smartlink_1',placement:32830396,impressions:3,clicks:0,revenue:.001}],
  }}));

  await page.setViewportSize({width:1280,height:620});
  await page.goto('/admin/');
  await page.getByRole('button',{name:'Solo necesarias'}).click();
  await page.locator('#tabs summary').filter({hasText:'Publicidad e integraciones'}).click();
  await page.getByRole('button',{name:'Reportes de Adsterra',exact:true}).click();
  const chart=page.getByRole('figure',{name:'Impresiones diarias de Adsterra'});
  await expect(chart.getByRole('listitem')).toHaveCount(30);
  expect((await chart.boundingBox()).height).toBeLessThan(235);
  for (const [width,height] of [[1280,620],[1024,500],[390,640],[320,480]]) {
    await page.setViewportSize({width,height});
    expect(await page.evaluate(()=>[document.scrollingElement.scrollHeight,document.scrollingElement.scrollWidth]))
      .toEqual([height,width]);
  }
  await page.getByRole('button',{name:'Datos diarios'}).click();
  await expect(chart).toBeHidden();
  await expect(page.getByRole('row')).toHaveCount(9);
  await page.getByRole('button',{name:'Siguiente'}).click();
  await expect(page.getByRole('cell',{name:'2026-11-22'})).toBeVisible();
  await page.getByRole('button',{name:'Sitios',exact:true}).click();
  await expect(page.getByRole('cell',{name:'Anime'})).toBeVisible();
  await page.getByRole('button',{name:'Bloques',exact:true}).click();
  await expect(page.getByRole('cell',{name:'Smartlink_1'})).toBeVisible();
});
