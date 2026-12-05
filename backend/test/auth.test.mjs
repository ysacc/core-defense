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
    '__Secure-neon-auth.session_token=sample; Secure; HttpOnly; Path=/identity; SameSite=Lax',
  ]);
  assert.equal((await proxy(req('https://outside.example'))).status,403);
  assert.equal((await proxy(req(site,'/identity/admin/create-user'))).status,404);
});
