import { createRemoteJWKSet, jwtVerify } from 'jose';

export function neonVerifier(authUrl, options = {}) {
  const url = new URL(authUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid Neon Auth URL');
  }
  const base = url.href.replace(/\/$/, '');
  const jwks = base + '/.well-known/jwks.json';
  const keys = options.keys ?? createRemoteJWKSet(new URL(jwks));
  return async function verify(token) {
    const { payload } = await jwtVerify(token, keys, {
      issuer: [base, url.origin], audience: url.origin, algorithms: ['EdDSA'], requiredClaims: ['sub', 'exp'],
    });
    if (payload.role === 'anonymous' || payload.sub === 'anonymous') {
      throw new Error('Anonymous token cannot authenticate a player');
    }
    if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 256) {
      throw new Error('Invalid subject');
    }
    return payload.sub;
  };
}
