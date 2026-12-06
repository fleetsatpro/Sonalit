import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

let publishToCentrifugo: (channel: string, data: unknown) => Promise<void>;

beforeAll(async () => {
  vi.stubEnv('CENTRIFUGO_API_URL', 'http://centrifugo.test');
  vi.stubEnv('CENTRIFUGO_API_KEY', 'test-api-key');
  vi.stubEnv('JWT_SECRET', 'test-jwt-secret-that-is-at-least-thirty-two-characters');
  ({ publishToCentrifugo } = await import('./centrifugo.js'));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('publishToCentrifugo', () => {
  it('resolves only after a successful Centrifugo result', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ result: {} }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(publishToCentrifugo('org:tenant-a:telemetry', { fixId: 'fix-1' })).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe('http://centrifugo.test/api/publish');
    expect(fetchMock).toHaveBeenCalledWith('http://centrifugo.test/api/publish', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'apikey test-api-key' }),
    }));
  });

  it('throws on non-2xx responses so the NATS consumer can retry', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 100, message: 'unavailable' } }), { status: 503 }),
    ));

    await expect(publishToCentrifugo('org:tenant-a:events', {})).rejects.toThrow('HTTP 503');
  });

  it('throws when Centrifugo returns an application-level error with HTTP 200', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 103, message: 'unauthorized' } }), { status: 200 }),
    ));

    await expect(publishToCentrifugo('org:tenant-a:events', {})).rejects.toThrow('unauthorized');
  });

  it('throws when a 2xx response omits the Centrifugo result object', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    ));

    await expect(publishToCentrifugo('org:tenant-a:events', {})).rejects.toThrow('invalid or missing');
  });

  it('throws when the response body is not valid JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response('not-json', { status: 200 }),
    ));

    await expect(publishToCentrifugo('org:tenant-a:events', {})).rejects.toThrow('invalid or missing');
  });
});
