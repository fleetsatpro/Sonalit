import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist');
const htmlPath = path.join(root, 'index.html');
if (!existsSync(htmlPath)) throw new Error('Capacitor build is missing dist/index.html');

const html = readFileSync(htmlPath, 'utf8');
const references = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map(match => match[1])
  .filter(value => !/^(?:https?:)?\/\//i.test(value) && !value.startsWith('data:'));

if (!references.length) throw new Error('No local JS/CSS assets found in dist/index.html');

for (const reference of references) {
  const url = new URL(reference, 'https://localhost');
  if (url.pathname.startsWith('/convoy-assets/')) {
    throw new Error(`Capacitor asset path points outside the packaged app root: ${reference}`);
  }
  const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const diskPath = path.join(root, relative);
  if (!existsSync(diskPath)) {
    throw new Error(`Referenced asset is missing from the APK web bundle: ${reference}`);
  }
}

const scripts = references
  .filter(value => /\.m?js(?:\?|$)/i.test(value))
  .map(value => {
    const relative = decodeURIComponent(new URL(value, 'https://localhost').pathname).replace(/^\/+/, '');
    return readFileSync(path.join(root, relative), 'utf8');
  })
  .join('\n');

if (!scripts.includes('sonalit-api-container-staging.griffinonyari.workers.dev')) {
  throw new Error('Guardian Convoy bundle does not include the Cloudflare API origin');
}
if (/railway\.app|backboard\.railway\.com/i.test(scripts)) {
  throw new Error('Guardian Convoy bundle still contains an active Railway endpoint');
}

console.log(`Capacitor asset verification passed: ${references.length} local references resolve; API origin is Cloudflare`);
