import test from 'node:test';
import assert from 'node:assert/strict';
import { GET as session, OPTIONS, POST } from '../../app/identity/ecosystem-session/route.js';
import { GET as admin } from '../../app/api/ecosystem-admin/route.js';

const root = 'https://nexodistrito.lat';
const anime = 'https://anime.nexodistrito.lat';
const sessionUrl = root+'/identity/ecosystem-session/';

test('only ecosystem sites can check or sign out of the shared session', async t=>{
  const upstream = t.mock.method(globalThis,'fetch',async (url, options)=>{
    assert.equal(options.headers.origin,root);
    assert.equal(options.headers.cookie,'__Secure-neon-auth.session_token=fixture');
    return url.endsWith('/sign-out')
      ? new Response(null,{status:204,headers:{'Set-Cookie':'__Secure-neon-auth.session_token=; Max-Age=0; Domain=.nexodistrito.lat; Path=/identity; Secure; HttpOnly'}})
      : Response.json({user:{id:'user',email:'private@example.invalid'},session:{id:'session'}});
  });
  assert.equal((await session(new Request(sessionUrl,{headers:{origin:'https://other.invalid'}}))).status,403);
  assert.equal((await POST(new Request(sessionUrl,{method:'POST'}))).status,403);
  assert.equal((await OPTIONS(new Request(sessionUrl,{method:'OPTIONS',headers:{origin:anime}}))).headers.get('Access-Control-Allow-Origin'),anime);
  assert.deepEqual(await (await session(new Request(sessionUrl,{headers:{origin:anime}}))).json(),{signedIn:false});
  const headers = {origin:anime,cookie:'__Secure-neon-auth.session_token=fixture; unrelated=private'};
  const signed = await session(new Request(sessionUrl,{headers}));
  assert.deepEqual(await signed.json(),{signedIn:true});
  assert.equal(signed.headers.get('Access-Control-Allow-Credentials'),'true');
  assert.match(signed.headers.get('Cache-Control'),/no-store/);
  const signedOut = await POST(new Request(sessionUrl,{headers,method:'POST'}));
  assert.match(signedOut.headers.get('Set-Cookie'),/Max-Age=0/);
  assert.equal(upstream.mock.callCount(),2);
});

test('ecosystem status requires an administrator', async t=>{
  const endpoint = root+'/api/ecosystem-admin/';
  const upstream = t.mock.method(globalThis,'fetch',async()=>Response.json({role:'player'}));
  assert.equal((await admin(new Request(endpoint))).status,401);
  assert.equal((await admin(new Request(endpoint,{headers:{authorization:'Bearer fixture'}}))).status,403);
  assert.equal(upstream.mock.callCount(),1);
});
