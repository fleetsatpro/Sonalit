import { describe, expect, test } from 'vitest';

import { resolveRealtimeWsUrl } from './realtimeEndpoint';

const WORKER_WS = 'wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket';

describe('resolveRealtimeWsUrl', () => {
  test('uses the Cloudflare Durable Object Centrifugo endpoint by default', () => expect(resolveRealtimeWsUrl()).toBe(WORKER_WS));
  test('routes legacy rt and Guardian hosts to Cloudflare', () => {
    expect(resolveRealtimeWsUrl('wss://rt.sonalit.io/connection/websocket')).toBe(WORKER_WS);
    expect(resolveRealtimeWsUrl('wss://centrifugo.sonalit.io/connection/websocket')).toBe(WORKER_WS);
  });
  test('routes the former Railway endpoint to Cloudflare', () => expect(resolveRealtimeWsUrl('wss://centrifugo-production-c103.up.railway.app/connection/websocket')).toBe(WORKER_WS));
  test('preserves an explicitly configured secure non-legacy endpoint', () => expect(resolveRealtimeWsUrl('wss://realtime.example.test/connection/websocket')).toBe('wss://realtime.example.test/connection/websocket'));
  test('rejects insecure remote and malformed values', () => {
    expect(resolveRealtimeWsUrl('ws://realtime.example.test/connection/websocket')).toBe(WORKER_WS);
    expect(resolveRealtimeWsUrl('not-a-url')).toBe(WORKER_WS);
  });
});
