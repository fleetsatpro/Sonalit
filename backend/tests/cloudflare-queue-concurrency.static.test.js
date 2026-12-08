'use strict';

const fs = require('node:fs');
const path = require('node:path');

const wrangler = fs.readFileSync(path.join(__dirname, '../../wrangler.toml'), 'utf8');

describe('Cloudflare queue concurrency protection for constrained Neon compute', () => {
  test('every Worker queue consumer has an explicit low concurrency ceiling', () => {
    const consumers = wrangler.split('[[queues.consumers]]').slice(1);
    expect(consumers).toHaveLength(9);
    for (const consumer of consumers) {
      expect(consumer).toMatch(/max_concurrency\s*=\s*1/);
    }
  });
});
