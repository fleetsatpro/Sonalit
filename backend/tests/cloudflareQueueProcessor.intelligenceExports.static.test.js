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

  test('Cloudflare uses native scheduled queues rather than registering Node cron jobs', () => {
    const app = read('../src/app.js');
    const start = app.indexOf('// ─── Cron jobs');
    const end = app.indexOf('// ─── Start server');
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const cronSection = app.slice(start, end);
    expect(app).toContain("const isCloudflareRuntime = String(process.env.SONALIT_RUNTIME_PLATFORM || \"\").toLowerCase() === \"cloudflare\";");
    expect(app).toContain("const shouldRegisterNodeCron = !isCloudflareRuntime");
    expect(cronSection).toContain('if (shouldRegisterNodeCron)');
    expect(cronSection).not.toContain("if (!process.env.GENERATE_OPENAPI && process.env.NODE_ENV !== 'test')");
  });

  test('queue imports expose intelligence handlers without starting the standalone Node leader loop', () => {
    const worker = read('../src/workers/worker.intelligence.js');
    expect(worker).toContain("const isCloudflareRuntime = String(process.env.SONALIT_RUNTIME_PLATFORM || '').toLowerCase() === 'cloudflare';");
    expect(worker).toContain("if (!isCloudflareRuntime) {");
    expect(worker).toContain('module.exports = {');
    const startup = worker.slice(worker.indexOf('module.exports = {'));
    expect(startup).toContain('// only the standalone Node worker owns this advisory-leader/timer lifecycle.');
    expect(startup).toContain('(async () => {');
  });

});
