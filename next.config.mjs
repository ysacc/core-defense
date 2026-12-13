import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  outputFileTracingRoot: projectRoot,
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const beforeFiles = [
      ...[['/', 'index.html'], ['/robots.txt', 'robots.txt'], ['/sitemap.xml', 'sitemap.xml'], ['/district-sw.js', 'worker.js']].map(([source, file]) => ({
        source,
        has: [{ type: 'host', value: 'nexodistrito\\.lat' }],
        destination: '/inicio/' + file,
      })),
      { source: '/invite/', destination: '/invite.html' },
      { source: '/overdrive/', destination: '/overdrive.html' },
      { source: '/:section((?!api(?:/|$)|identity(?:/|$))[^/]+?)/:segments*/', destination: '/:section/:segments*/index.html' },
    ];
    if (process.env.NODE_ENV === 'development') {
      beforeFiles.push({
        source: '/identity/:path*',
        destination: 'http://localhost:3000/identity/:path*',
      });
      beforeFiles.push({
        source: '/api/:path*',
        destination: 'http://localhost:3000/api/:path*',
      });
    }

    return { beforeFiles, afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
