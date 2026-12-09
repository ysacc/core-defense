import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  outputFileTracingRoot: projectRoot,
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: true,
  async rewrites() {
    const beforeFiles = [
      { source: '/invite/', destination: '/invite.html' },
      { source: '/overdrive/', destination: '/overdrive.html' },
      { source: '/:segments+/', destination: '/:segments+/index.html' },
    ];
    if (process.env.NODE_ENV === 'development') {
      beforeFiles.push({
        source: '/api/:path*',
        destination: 'http://localhost:3000/api/:path*',
      });
    }

    return { beforeFiles, afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
