import { describe, expect, test } from 'vitest';

import { resolveRealtimeWsUrl } from './realtimeEndpoint';

describe('resolveRealtimeWsUrl', () => {
  test('uses the canonical realtime domain by default', () => {
    expect(resolveRealtimeWsUrl()).toBe('wss://rt.sonalit.com/connection/websocket');
  });

  test('rejects the unresolved legacy rt hostname', () => {
    expect(resolveRealtimeWsUrl('wss://rt.sonalit.io/connection/websocket'))
      .toBe('wss://rt.sonalit.com/connection/websocket');
  });

  test('rejects the stale Guardian hostname', () => {
    expect(resolveRealtimeWsUrl('wss://centrifugo.sonalit.io/connection/websocket'))
      .toBe('wss://rt.sonalit.com/connection/websocket');
  });

  test('migrates the former Railway realtime host to the Cloudflare Worker', () => {
    expect(resolveRealtimeWsUrl('wss://centrifugo-production-c103.up.railway.app/connection/websocket'))
      .toBe('wss://rt.sonalit.com/connection/websocket');
  });

  test('migrates the former Worker preview hostname to the canonical realtime domain', () => {
    expect(resolveRealtimeWsUrl('wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket'))
      .toBe('wss://rt.sonalit.com/connection/websocket');
  });

  test('preserves an explicitly configured non-legacy endpoint', () => {
    expect(resolveRealtimeWsUrl('wss://realtime.example.test/connection/websocket'))
      .toBe('wss://realtime.example.test/connection/websocket');
  });

  test('fails closed on malformed values', () => {
    expect(resolveRealtimeWsUrl('not-a-url'))
      .toBe('wss://rt.sonalit.com/connection/websocket');
  });
});
