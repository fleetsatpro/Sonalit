import { Centrifuge } from 'centrifuge';
import api from './api';

// The backend fully migrated its realtime layer to Centrifugo; the
// socket.io-client this app used to import had no server to connect to
// (backend/src has zero Socket.IO server code), so every "live" event
// (position updates, panic/SOS, alerts, geofence events) silently never
// fired. This client replaces that dead transport with the same one
// apps/web uses through the Cloudflare Durable Object gateway.

let client = null;
const DEFAULT_WS_URL = 'wss://sonalit-api-container-staging.griffinonyari.workers.dev/connection/websocket';
const LEGACY_WS_HOSTS = new Set(['rt.sonalit.io', 'rt.sonalit.com', 'centrifugo.sonalit.io', 'centrifugo-production-c103.up.railway.app']);

function resolveWsUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return DEFAULT_WS_URL;
  try {
    const parsed = new URL(value);
    return LEGACY_WS_HOSTS.has(parsed.hostname.toLowerCase()) ? DEFAULT_WS_URL : value;
  } catch (_) {
    return DEFAULT_WS_URL;
  }
}


// One Subscription per channel, fanned out to every registered handler —
// mirrors apps/web's lib/centrifuge.ts so multiple components can share a
// single org-channel subscription without Centrifuge's "already exists" error.
const channelSubs = new Map();

async function fetchConnectionToken() {
  const { data } = await api.post('/realtime/token');
  return data.token;
}

export function getCentrifuge() {
  if (!client) {
    client = new Centrifuge(resolveWsUrl(import.meta.env.VITE_CENTRIFUGO_URL), {
      getToken: fetchConnectionToken,
    });
    client.connect();
  }
  return client;
}

export function disconnectCentrifuge() {
  if (client) {
    client.disconnect();
    client = null;
    channelSubs.clear();
  }
}

export function subscribe(channel, handler) {
  const c = getCentrifuge();
  let entry = channelSubs.get(channel);
  if (!entry) {
    const handlers = new Set();
    const sub = c.newSubscription(channel, { recoverable: true });
    sub.on('publication', (ctx) => {
      for (const h of handlers) h(ctx.data);
    });
    sub.subscribe();
    entry = { sub, handlers };
    channelSubs.set(channel, entry);
  }
  entry.handlers.add(handler);
  return () => {
    const e = channelSubs.get(channel);
    if (!e || !e.handlers.delete(handler) || e.handlers.size > 0) return;
    channelSubs.delete(channel);
    e.sub.unsubscribe();
    e.sub.removeAllListeners();
    client?.removeSubscription(e.sub);
  };
}
