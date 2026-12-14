// Keeps the desktop, Android app and PWA identity identical for this bundle.
// Values are decoded from the ignored .env file, so custom bundles only need
// their own hidden values before running the normal build.

import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

async function writeAtomic(path, content) {
  const temp = `${path}.tmp-${process.pid}`;
  let lastError;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await writeFile(temp, content, 'utf8');
      await rename(temp, path);
      return;
    } catch (error) {
      lastError = error;
      await new Promise((done) => setTimeout(done, 150 * (attempt + 1)));
    }
  }
  await rm(temp, { force: true }).catch(() => undefined);
  throw lastError;
}

const decode = (value) => (value || '').trim()
  ? Buffer.from((value || '').trim(), 'base64').toString('utf8')
  : '';
const escapeHtml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const name = decode(process.env.VITE_HIDDEN_MOBILE_NAME) || 'DIRMS Storebox';
const shortName = decode(process.env.VITE_HIDDEN_MOBILE_SHORT_NAME) || name;
const tagline = decode(process.env.VITE_HIDDEN_SPLASH_TAGLINE) || 'Inventory and records, ready when you are';

const manifest = {
  name: `${name} Cloud Sync`,
  short_name: shortName,
  description: 'Offline inventory and sales with Cloud Sync for connected devices.',
  start_url: '/?install=1',
  scope: '/',
  display: 'standalone',
  orientation: 'any',
  background_color: '#FFFFFF',
  theme_color: '#0052D4',
  icons: [
    {
      src: '/logo.png',
      sizes: 'any',
      type: 'image/png',
      purpose: 'any maskable',
    },
  ],
  shortcuts: [
    {
      name: `Open ${shortName}`,
      short_name: shortName,
      description: 'Open the saved business app',
      url: '/?install=1',
    },
  ],
};

await writeAtomic(resolve('public/manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);

const indexPath = resolve('index.html');
let html = await readFile(indexPath, 'utf8');
html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(name)} — Cloud Sync Edition</title>`);
html = html.replace(/(<img src="\/logo\.png" alt=")[^"]*(" class="logo" \/>)/, `$1${escapeHtml(name)}$2`);
html = html.replace(
  /(<meta name="apple-mobile-web-app-title" content=")[^"]*(" \/>)/,
  `$1${escapeHtml(shortName)}$2`
);
html = html.replace(/(<div class="title">)[\s\S]*?(<\/div>)/, `$1${escapeHtml(name)}$2`);
html = html.replace(/(<div class="subtitle">)[\s\S]*?(<\/div>)/, `$1${escapeHtml(tagline)}$2`);
await writeAtomic(indexPath, html);

console.log(`Mobile identity synced: ${name}`);
