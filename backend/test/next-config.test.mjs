import { test } from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../../next.config.mjs';

test('maps legacy directory pages and special static HTML routes', async () => {
  const { beforeFiles } = await nextConfig.rewrites();
  assert.deepEqual(beforeFiles.slice(0, 7), [
    {
      source: '/',
      has: [{ type: 'host', value: 'nexodistrito\\.lat' }],
      destination: '/inicio/index.html',
    },
    ...['robots.txt', 'sitemap.xml'].map(file => ({
      source: '/' + file,
      has: [{ type: 'host', value: 'nexodistrito\\.lat' }],
      destination: '/inicio/' + file,
    })),
    {
      source: '/district-sw.js',
      has: [{ type: 'host', value: 'nexodistrito\\.lat' }],
      destination: '/inicio/worker.js',
    },
    { source: '/invite/', destination: '/invite.html' },
    { source: '/overdrive/', destination: '/overdrive.html' },
    { source: '/:section((?!api(?:/|$)|identity(?:/|$)|tv(?:/|$))[^/]+?)/:segments*/', destination: '/:section/:segments*/index.html' },
  ]);
});

test('proxies development API requests only to the local backend', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    const development = await nextConfig.rewrites();
    assert.equal(
      development.afterFiles.find(({ source }) => source === '/api/:path*')?.destination,
      'http://localhost:3000/api/:path*',
    );

    process.env.NODE_ENV = 'production';
    const production = await nextConfig.rewrites();
    assert.equal(production.beforeFiles.some(({ source }) => source === '/api/:path*'), false);
    assert.match(production.afterFiles.find(({ source }) => source === '/api/:path*').destination,/\.neon\.tech\/api\//);
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});
