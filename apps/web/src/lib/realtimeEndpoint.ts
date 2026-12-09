const DEFAULT_REALTIME_WS_URL = 'wss://rt.sonalit.com/connection/websocket';

const LEGACY_REALTIME_HOSTS = new Set([
  'rt.sonalit.io',
  'centrifugo.sonalit.io',
  'centrifugo-production-c103.up.railway.app',
]);

export function resolveRealtimeWsUrl(raw?: string | null): string {
  const value = String(raw ?? '').trim();
  if (!value) return DEFAULT_REALTIME_WS_URL;
  try {
    const url = new URL(value);
    if (LEGACY_REALTIME_HOSTS.has(url.hostname.toLowerCase())) return DEFAULT_REALTIME_WS_URL;
    if (url.protocol !== 'wss:' && !(url.protocol === 'ws:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return DEFAULT_REALTIME_WS_URL;
    return value;
  } catch {
    return DEFAULT_REALTIME_WS_URL;
  }
}

export const CENTRIFUGO_WS_URL = resolveRealtimeWsUrl(import.meta.env['VITE_CENTRIFUGO_URL'] as string | undefined);
