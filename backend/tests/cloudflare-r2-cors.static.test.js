'use strict';

const fs = require('node:fs');
const path = require('node:path');

const worker = fs.readFileSync(
  path.join(__dirname, '../../cloudflare/worker.mjs'),
  'utf8',
);

describe('Cloudflare R2 capability CORS', () => {
  test('signed R2 uploads and downloads allow the configured Capacitor app origins', () => {
    const match = worker.match(/function r2CorsHeaders[\s\S]*?const allowed = \[([^\]]+)\]/);
    expect(match).not.toBeNull();
    for (const origin of [
      'https://sonalit.com',
      'https://www.sonalit.com',
      'https://get.sonalit.com',
      'https://localhost',
      'capacitor://localhost',
    ]) {
      expect(match[1]).toContain(origin);
    }
  });

  test('R2 capability responses vary by origin and do not enable credentialed wildcard CORS', () => {
    const match = worker.match(/function r2CorsHeaders[\s\S]*?return \{([\s\S]*?)\n  \};/);
    expect(match).not.toBeNull();
    expect(match[1]).toContain('"vary": "Origin"');
    expect(match[1]).not.toContain('"access-control-allow-credentials": "true"');
  });
});
