import { readFileSync } from 'node:fs';
import path from 'node:path';

const generatedFile = 'index.html';
const html = readFileSync(path.join(process.cwd(), 'public', generatedFile), 'utf8');
const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
const body = html.match(/<body\b([^>]*)>([\s\S]*?)<\/body>/i);

if (!head || !body) {
  throw new Error(`Generated homepage is missing its head or body: public/${generatedFile}`);
}

const bodyClass = body[1].match(/\bclass=["']([^"']+)["']/i)?.[1];
if (!bodyClass) {
  throw new Error(`Generated homepage is missing its body class: public/${generatedFile}`);
}

const scriptTags = [...body[2].matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const scripts = scriptTags.map(([, attributes, contents]) => {
  const src = attributes.match(/\bsrc=["']([^"']+)["']/i)?.[1];
  const type = attributes.match(/\btype=["']([^"']+)["']/i)?.[1];
  if (!src || !src.startsWith('/') || src.startsWith('//') || src.includes('\\') ||
      (type && type !== 'module') || contents.trim()) {
    throw new Error(`Generated homepage contains an unsupported script: public/${generatedFile}`);
  }

  return { src, type };
});

export const legacyHomepage = {
  head: head[1],
  bodyClass,
  bodyHtml: body[2].replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ''),
  scripts,
};
