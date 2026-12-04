import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { neonVerifier } from '../auth.mjs';

const origin = 'https://sample.neon.tech';
const { publicKey, privateKey } = await generateKeyPair('EdDSA');
const keys = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: 'test' }] });
const verify = neonVerifier(origin + '/neondb/auth/', { keys });

async function token({ issuer = origin, audience = origin, subject = 'p1', expiration = '1m', key = privateKey } = {}) {
  return new SignJWT({}).setProtectedHeader({ alg: 'EdDSA', kid: 'test' })
    .setIssuer(issuer).setAudience(audience).setSubject(subject).setExpirationTime(expiration).sign(key);
}

test('verifies signed Neon JWTs using the origin for issuer and audience', async () => {
  assert.equal(await verify(await token()), 'p1');
});

test('rejects wrong issuer, audience, signature, expired tokens and empty subject', async () => {
  const wrong = await generateKeyPair('EdDSA');
  for (const options of [
    { issuer: origin + '/neondb/auth' }, { audience: 'other' }, { key: wrong.privateKey },
    { expiration: 0 }, { subject: '' },
  ]) {
    await assert.rejects(async () => verify(await token(options)));
  }
});

test('rejects insecure Auth configuration', () => {
  assert.throws(() => neonVerifier('http://example.org/neondb/auth'));
  assert.throws(() => neonVerifier('https://user:password@example.org/neondb/auth'));
});
