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
    if(path==='/api/admin/monetization-reports')return route.fulfill({json:reports});
    const report=route.request().postDataJSON();
    expect(report).toEqual({revenue_cents:1234,cost_cents:200,ad_impressions:2500});
    reports=[{day:path.split('/').at(-1),...report}];
    return route.fulfill({json:reports[0]});
  });
  await page.goto('/admin/');
  await expect(page.getByText('Snake encabeza', {exact:false})).toBeVisible();
  await expect(page.getByText('Revisa el tutorial', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Registrar ingresos y costos'}).click();
  await page.getByLabel('Ingresos estimados (USD)').fill('12.34');
  await page.getByLabel('Costos (USD)').fill('2');
  await page.getByLabel('Impresiones de anuncios').fill('2500');
  await page.getByRole('button',{name:'Crear'}).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await expect(page.getByRole('cell',{name:'2500'})).toBeVisible();
  await page.getByRole('button',{name:'Editar'}).click();
  await expect(page.getByLabel('Ingresos estimados (USD)')).toHaveValue('12.34');
});
