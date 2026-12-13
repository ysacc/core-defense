import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

test('the ecosystem opens the central account and synchronizes the account menu',async({page})=>{
  const root='https://nexodistrito.lat';
  const anime='https://anime.nexodistrito.lat/ficha/ejemplo?modo=visor';
  const manga='https://manga.nexodistrito.lat/ficha/ejemplo';
  const source=await readFile(new URL('../portal/nexo-common.js',import.meta.url),'utf8');
  let signedIn=false;
  await page.route(/^https:\/\/(?:anime|manga)\.nexodistrito\.lat\//,route=>{
    if (route.request().url().includes('/nexo-common.js')) return route.fulfill({contentType:'text/javascript; charset=utf-8',body:source});
    return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><header class="wiki-bar"><nav data-nexo-account></nav></header><script src="/nexo-common.js"></script>'});
  });
  await page.route(root+'/identity/ecosystem-session/',route=>{
    const origin=route.request().headers().origin ?? 'https://anime.nexodistrito.lat';
    const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true',
      'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(route.request().method()==='POST') signedIn=false;
    return route.fulfill({headers,json:{signedIn}});
  });
  await page.route(root+'/cuenta/**',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:'<h1>Cuenta de NexoDistrito</h1>'}));
  const authLink=page.getByRole('link',{name:'Iniciar sesión',exact:true});
  await page.goto(anime);
  await expect(authLink).toBeVisible();
  await authLink.click();
  await expect(page.getByRole('heading',{name:'Cuenta de NexoDistrito'})).toBeVisible();
  expect(new URL(page.url()).origin).toBe(root);
  expect(new URL(page.url()).searchParams.get('returnTo')).toBe(anime);

  signedIn=true;
  await page.goto(anime);
  const summary=page.locator('[data-nexo-account] summary');
  await summary.click();
  await expect(page.getByRole('link',{name:'Abrir mi cuenta'})).toHaveAttribute('href',root+'/cuenta/');
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('button',{name:'Cerrar sesión'})).toBeVisible();
  await page.goto(manga);
  await page.locator('[data-nexo-account] summary').click();
  await page.getByRole('button',{name:'Cerrar sesión'}).click();
  await expect(authLink).toBeVisible();
  await page.goto(anime);
  await expect(authLink).toBeVisible();
});
