'use strict';

const fs = require('fs');
const path = require('path');

describe('Cloudflare intelligence queue handler exports', () => {
  const read = (relativePath) => fs.readFileSync(path.join(__dirname, relativePath), 'utf8');

  test('worker.intelligence exports every handler consumed by the queue processor', () => {
    const worker = read('../src/workers/worker.intelligence.js');
    const queue = read('../src/workers/cloudflareQueueProcessor.js');

    for (const handler of ['evaluateSpatialEye', 'runPublicationRecovery', 'runPublicationBoundary']) {
      expect(worker).toContain(handler);
      expect(queue).toContain('intelligence.' + handler);
    }
    expect(worker).toContain('module.exports = {');
  });
});
