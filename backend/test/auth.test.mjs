import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { neonVerifier } from '../auth.mjs';

const origin = 'https://sample.neon.tech';
const { publicKey, privateKey } = await generateKeyPair('EdDSA');
const keys = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: 'test' }] });
const verify = neonVerifier(origin + '/neondb/auth/', { keys });

async function token({ issuer = origin, audience = origin, subject = 'p1', role, expiration = '1m', key = privateKey } = {}) {
  return new SignJWT({role}).setProtectedHeader({ alg: 'EdDSA', kid: 'test' })
    .setIssuer(issuer).setAudience(audience).setSubject(subject).setExpirationTime(expiration).sign(key);
}

test('accepts the configured Neon Auth URL and legacy host issuer with the exact audience', async () => {
  assert.equal(await verify(await token()), 'p1');
  assert.equal(await verify(await token({issuer:origin+'/neondb/auth',role:'authenticated'})), 'p1');
});

test('rejects wrong issuer, audience, signature, expired tokens and empty subject', async () => {
  const wrong = await generateKeyPair('EdDSA');
  for (const options of [
    { issuer: origin + '/other/auth' }, { audience: 'other' }, { key: wrong.privateKey },
    { expiration: 0 }, { subject: '' }, { role:'anonymous' }, { subject:'anonymous' },
  ]) {
    await assert.rejects(async () => verify(await token(options)));
  }
});

test('rejects insecure Auth configuration', () => {
  assert.throws(() => neonVerifier('http://example.org/neondb/auth'));
  assert.throws(() => neonVerifier('https://user:password@example.org/neondb/auth'));
});

test('forwards only Neon cookies to the configured provider and keeps them first-party',async()=>{
  const {identityProxy}=await import('../identity-proxy.mjs');
  const site='https://games.nexodistrito.lat';
  const proxy=identityProxy(origin+'/neondb/auth',site,async(url,{headers,method})=>{
    assert.equal(url.href,origin+'/neondb/auth/sign-in/email');
    assert.equal(method,'POST');
    assert.equal(headers.get('origin'),site);
    assert.equal(headers.get('cookie'),'__Secure-neon-auth.session_token=test');
    assert.equal(headers.has('host'),false);
    const responseHeaders=new Headers();
    responseHeaders.append('set-cookie','__Secure-neon-auth.session_token=sample; Secure; HttpOnly; SameSite=None; Partitioned; Domain=sample.neon.tech; Path=/');
    responseHeaders.append('set-cookie','unrelated=value; Path=/');
    return new Response('{}',{headers:responseHeaders});
  });
  const req=(appOrigin,path='/identity/sign-in/email')=>new Request(site+path,{
    method:'POST',headers:{origin:appOrigin,cookie:'app_private=omit; __Secure-neon-auth.session_token=test'},
  });
  const response=await proxy(req(site));
  assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.deepEqual(response.headers.getSetCookie(),[
    '__Secure-neon-auth.session_token=sample; Secure; HttpOnly; Path=/identity; SameSite=Lax; Domain=.nexodistrito.lat',
  ]);
  assert.equal((await proxy(req('https://outside.example'))).status,403);
  assert.equal((await proxy(req(site,'/identity/admin/create-user'))).status,404);
});

test('shares auth cookies only on canonical sites and keeps previews host-only',async()=>{
  const {identityProxy}=await import('../identity-proxy.mjs');
  const site='https://games.nexodistrito.lat';
  const proxy=identityProxy(origin+'/neondb/auth',site,async(_url,{headers})=>{
    const responseHeaders=new Headers();
    responseHeaders.append('set-cookie','__Secure-neon-auth.session_token=sample; Secure; HttpOnly; SameSite=None; Domain=sample.neon.tech; Path=/');
    return new Response('{}',{headers:responseHeaders});
  });
  const request=originValue=>new Request(site+'/identity/sign-in/email',{
    method:'POST',headers:{origin:originValue},
  });
  for (const siteOrigin of [
    'https://nexodistrito.lat',
    'https://games.nexodistrito.lat',
    'https://anime.nexodistrito.lat',
    'https://manga.nexodistrito.lat',
    'https://news.nexodistrito.lat',
    'https://wikigames.nexodistrito.lat',
  ]) {
    const response=await proxy(request(siteOrigin));
    assert.equal(response.status,200,siteOrigin);
    assert.equal(response.headers.getSetCookie()[0].endsWith('Domain=.nexodistrito.lat'),true,siteOrigin);
  }
  const preview=await proxy(request('https://core-defense-pied.vercel.app'));
  assert.equal(preview.headers.getSetCookie()[0].includes('Domain='),false);
  const localProxy=identityProxy(origin+'/neondb/auth','http://localhost:3000',async()=>new Response('{}'));
  assert.equal((await localProxy(request('http://localhost:3180'))).status,200);
});

test('logs upstream failures without exposing provider error details',async t=>{
  const {identityProxy}=await import('../identity-proxy.mjs');
  const logs=[];
  t.mock.method(console,'error',(...values)=>logs.push(values));
  const site='https://games.nexodistrito.lat';
  const proxy=identityProxy(origin+'/neondb/auth',site,async()=>{
    throw new Error('secret provider response');
  });
  const response=await proxy(new Request(site+'/identity/get-session',{
    headers:{origin:site},
  }));
  assert.equal(response.status,502);
  assert.deepEqual(logs,[['Neon Auth proxy upstream failure',{
    action:'get-session',errorType:'Error',
  }]]);
  assert.equal(JSON.stringify(logs).includes('secret'),false);
});

test('republishes a verified legacy session for the shared domain and uses the canonical upstream origin',async()=>{
  const {identityProxy}=await import('../identity-proxy.mjs');
  const app='https://games.nexodistrito.lat';
  const anime='https://anime.nexodistrito.lat';
  const legacy='__Secure-neon-auth.session_token=test';
  const proxy=identityProxy(origin+'/neondb/auth',app,async(_url,{headers})=>{
    assert.equal(headers.get('origin'),app);
    return Response.json({user:{id:'player'},session:{id:'verified'}});
  });
  const request=(cookie,site=anime)=>new Request(site+'/identity/get-session?shareSession=1',{headers:{cookie,origin:site}});
  const response=await proxy(request(legacy));
  assert.deepEqual(response.headers.getSetCookie(),[
    legacy+'; Secure; HttpOnly; Path=/identity; SameSite=Lax; Domain=.nexodistrito.lat',
  ]);
  assert.equal((await response.json()).user.id,'player');
  assert.deepEqual((await proxy(request(legacy+'; __Secure-neon-auth.session_token=other'))).headers.getSetCookie(),[]);
  const guest=identityProxy(origin+'/neondb/auth',app,async()=>Response.json(null));
  assert.deepEqual((await guest(request(legacy))).headers.getSetCookie(),[]);
  const preview='https://core-defense-pied.vercel.app';
  const previewProxy=identityProxy(origin+'/neondb/auth',app,async()=>Response.json({user:{id:'p'},session:{id:'s'}}));
  assert.deepEqual((await previewProxy(request(legacy,preview))).headers.getSetCookie(),[]);
});
