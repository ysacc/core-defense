import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const destination = new URL('public/', root);
await mkdir(destination, { recursive: true });
const assets = [
  'acerca', 'admin', 'chess-pro', 'cuenta', 'desafio', 'juegos', 'privacidad', 'terminos', 'zombie-siege',
  'ad-manager.mjs', 'arena3d.js', 'catalog.js', 'classic.js', 'game.js', 'index.html', 'map.js',
  'overdrive.html', 'partners.json', 'portal.css', 'robots.txt', 'sitemap.xml', 'style.css',
];
for (const asset of assets) {
  await cp(new URL(asset, root), new URL(asset, destination), { recursive: true });
}
await build({
  entryPoints: {
    'nexus-account': 'portal/account.mjs',
    'nexus-auth': 'portal/auth-client.mjs',
  },
  outdir: fileURLToPath(destination),
  outExtension: { '.js': '.mjs' },
  bundle: true,
  minify: true,
  splitting: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
});
