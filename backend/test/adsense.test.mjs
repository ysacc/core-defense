import test from 'node:test';
import assert from 'node:assert/strict';
import { adsenseVerification } from '../adsense.mjs';

const origin='https://games.example.test';
const config={PUBLIC_ADSENSE_PUBLISHER_ID:'pub-1234567890123456',PUBLIC_ADSENSE_SITE_HOST:'games.example.test'};

test('AdSense verification is absent without explicit configuration',()=>{
  assert.equal(adsenseVerification({},origin),null);
});
test('configured custom domain can publish verification without an ad loader',()=>{
  assert.deepEqual(adsenseVerification(config,origin),{
    adsTxt:'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n',
    meta:'<meta name="google-adsense-account" content="ca-pub-1234567890123456">',
  });
});
test('rejects partial, malformed and mismatched config including Vercel aliases',()=>{
  assert.throws(()=>adsenseVerification({...config,PUBLIC_ADSENSE_SITE_HOST:''},origin));
  assert.throws(()=>adsenseVerification({...config,PUBLIC_ADSENSE_PUBLISHER_ID:'fake'},origin));
  assert.throws(()=>adsenseVerification(config,'https://news.example.test'));
  const vercel='arcade.vercel.app';
  assert.throws(()=>adsenseVerification({...config,PUBLIC_ADSENSE_SITE_HOST:vercel},'https://'+vercel));
});
