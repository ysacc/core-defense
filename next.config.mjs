import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serviceOrigin } from './backend/portal/district-sites.mjs';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  outputFileTracingRoot: projectRoot,
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async redirects() {
    return ['cuenta','admin'].map(section=>({
      source:'/'+section+'/',
      has:[{type:'host',value:'games\\.nexodistrito\\.lat'}],
      destination:'https://nexodistrito.lat/'+section+'/',
      permanent:false,
    }));
  },
  async rewrites() {
    const beforeFiles = [
      ...[['/', 'index.html'], ['/robots.txt', 'robots.txt'], ['/sitemap.xml', 'sitemap.xml'], ['/district-sw.js', 'worker.js']].map(([source, file]) => ({
        source,
        has: [{ type: 'host', value: 'nexodistrito\\.lat' }],
        destination: '/inicio/' + file,
      })),
      { source: '/invite/', destination: '/invite.html' },
      { source: '/overdrive/', destination: '/overdrive.html' },
      { source: '/:section((?!api(?:/|$)|identity(?:/|$)|tv(?:/|$))[^/]+?)/:segments*/', destination: '/:section/:segments*/index.html' },
    ];
    const backend = process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : serviceOrigin;
    const afterFiles = [
      { source: '/identity/:path*', destination: backend+'/identity/:path*' },
      { source: '/api/:path*', destination: backend+'/api/:path*' },
    ];
    return { beforeFiles, afterFiles, fallback: [] };
  },
};

export default nextConfig;
