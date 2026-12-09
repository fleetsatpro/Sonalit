'use strict';

process.env.JWT_SECRET = 'test-jwt-secret';

const mockFetch = jest.fn();
global.fetch = mockFetch;

jest.mock('../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('centrifugo publish()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.CENTRIFUGO_API_KEY;
    delete process.env.CENTRIFUGO_API_URL;
    delete process.env.CENTRIFUGO_URL;
    // Force module re-evaluation with new env
    jest.resetModules();
  });

  test('does nothing when CENTRIFUGO_API_KEY is not set', async () => {
    const { publish } = require('../src/realtime/centrifugo');
    await publish('test-channel', { foo: 1 });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  test('POSTs to /api/publish with correct headers when API key is set', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ result: {} }) });
    const { publish } = require('../src/realtime/centrifugo');
    await publish('vehicle:update', { vehicleId: 'v1' });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/publish'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'X-API-Key': 'secret-key' }),
      })
    );
  });


  test('prefers the dedicated API URL over the legacy connection URL', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    process.env.CENTRIFUGO_API_URL = 'https://sonalit-api-container-staging.griffinonyari.workers.dev';
    process.env.CENTRIFUGO_URL = 'https://legacy-api.example.test';
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ result: {} }) });
    const { publish } = require('../src/realtime/centrifugo');
    await publish('vehicle:update', { vehicleId: 'v1' });
    expect(mockFetch).toHaveBeenCalledWith(
      'https://sonalit-api-container-staging.griffinonyari.workers.dev/api/publish',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'X-API-Key': 'secret-key' }),
        signal: expect.any(AbortSignal),
      })
    );
  });

  test('unsubscribeUserFromChannel fails closed if the API key is missing', async () => {
    const { unsubscribeUserFromChannel } = require('../src/realtime/centrifugo');
    await expect(unsubscribeUserFromChannel('user-1', 'org#org-1#comms#channel-1')).resolves.toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  test('POSTs a targeted unsubscribe for the specified user and channel', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ result: {} }) });
    const { unsubscribeUserFromChannel } = require('../src/realtime/centrifugo');
    await expect(unsubscribeUserFromChannel('user-1', 'org#org-1#comms#channel-1')).resolves.toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/unsubscribe'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'X-API-Key': 'secret-key' }),
        body: JSON.stringify({ user: 'user-1', channel: 'org#org-1#comms#channel-1' }),
      })
    );
  });

  test('rejects an empty successful HTTP response for targeted unsubscribe', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    const { unsubscribeUserFromChannel } = require('../src/realtime/centrifugo');
    await expect(unsubscribeUserFromChannel('user-1', 'org#org-1#comms#channel-1')).resolves.toBe(false);
  });

  test('rejects an unreadable successful HTTP response for targeted unsubscribe', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => { throw new SyntaxError('invalid JSON'); } });
    const { unsubscribeUserFromChannel } = require('../src/realtime/centrifugo');
    await expect(unsubscribeUserFromChannel('user-1', 'org#org-1#comms#channel-1')).resolves.toBe(false);
  });

  test('reports targeted unsubscribe failure so SJM can roll back roster changes', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ error: { code: 105, message: 'channel not allowed' } }) });
    const { unsubscribeUserFromChannel } = require('../src/realtime/centrifugo');
    await expect(unsubscribeUserFromChannel('user-1', 'org#org-1#comms#channel-1')).resolves.toBe(false);
  });

  test('logs Centrifugo application errors returned with HTTP 200', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ error: { code: 105, message: 'channel not allowed' } }),
    });
    const { publish } = require('../src/realtime/centrifugo');
    const { warn } = require('../src/utils/logger');
    await publish('test-channel', {});
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('channel not allowed'));
  });

  test('logs warning on non-ok response', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockResolvedValueOnce({ ok: false, status: 503 });
    const { publish } = require('../src/realtime/centrifugo');
    const { warn } = require('../src/utils/logger');
    await publish('test-channel', {});
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('503'));
  });

  test('logs warning on fetch network error', async () => {
    process.env.CENTRIFUGO_API_KEY = 'secret-key';
    mockFetch.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const { publish } = require('../src/realtime/centrifugo');
    const { warn } = require('../src/utils/logger');
    await publish('test-channel', {});
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ECONNREFUSED'));
  });
});
