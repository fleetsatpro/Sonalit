const CANONICAL_REALTIME_WS_URL = 'wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket';

const LEGACY_REALTIME_HOSTS = new Set([
  'rt.sonalit.io',
  'centrifugo.sonalit.io',
  'centrifugo-production-c103.up.railway.app',
  'rt.sonalit.com',
]);

export function resolveRealtimeWsUrl(raw?: string | null): string {
  const value = String(raw ?? '').trim();
  if (!value) return CANONICAL_REALTIME_WS_URL;

  try {
    const url = new URL(value);
    if (LEGACY_REALTIME_HOSTS.has(url.hostname.toLowerCase())) {
      return CANONICAL_REALTIME_WS_URL;
    }
    return value;
  } catch {
    return CANONICAL_REALTIME_WS_URL;
  }
}

export const CENTRIFUGO_WS_URL = resolveRealtimeWsUrl(
  import.meta.env['VITE_CENTRIFUGO_URL'] as string | undefined,
);
