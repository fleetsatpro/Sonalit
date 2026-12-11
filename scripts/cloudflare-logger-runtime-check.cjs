'use strict';

const assert = require('node:assert/strict');
const loggerPath = require.resolve('../backend/src/utils/logger.js');
const runtimeKeys = ['SONALIT_RUNTIME_PLATFORM', 'CLOUDFLARE_WORKERS', 'RUNTIME_PROVIDER'];
const original = Object.fromEntries(runtimeKeys.map(key => [key, process.env[key]]));

function loadWithRuntime(overrides) {
  delete require.cache[loggerPath];
  for (const key of runtimeKeys) delete process.env[key];
  Object.assign(process.env, overrides);
  const logger = require(loggerPath);
  const names = logger.transports.map(transport => transport.constructor.name);
  logger.close();
  return names;
}

try {
  const cloudflare = loadWithRuntime({ SONALIT_RUNTIME_PLATFORM: 'cloudflare' });
  assert.equal(cloudflare.filter(name => name === 'Console').length, 1,
    'Cloudflare must keep a console logger');
  assert.equal(cloudflare.filter(name => name === 'File').length, 0,
    'Cloudflare must not construct filesystem-backed transports');

  const node = loadWithRuntime({});
  assert.equal(node.filter(name => name === 'Console').length, 1,
    'Node runtime must keep a console logger');
  assert.equal(node.filter(name => name === 'File').length, 2,
    'Node runtime must retain both existing rotating file transports');

  console.log('PASS: Cloudflare logger is filesystem-free; Node retains both rotating file transports.');
} finally {
  delete require.cache[loggerPath];
  for (const key of runtimeKeys) {
    if (original[key] === undefined) delete process.env[key];
    else process.env[key] = original[key];
  }
}
