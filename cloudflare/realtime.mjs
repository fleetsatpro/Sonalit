import { DurableObject } from "cloudflare:workers";

function decodeBase64Url(value) {
  const normalized = String(value || "").replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function verifyHs256Jwt(token, secret) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header;
  let claims;
  try {
    header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
  } catch {
    return null;
  }
  if (header?.alg !== "HS256" || !claims || typeof claims !== "object") return null;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1]),
  );
  if (!valid) return null;
  const now = Math.floor(Date.now() / 1000);
  if (claims.exp !== undefined && Number(claims.exp) <= now) return null;
  if (claims.nbf !== undefined && Number(claims.nbf) > now) return null;
  return claims;
}

function send(ws, value) {
  if (!ws || ws.readyState !== 1) return false;
  try {
    ws.send(JSON.stringify(value) + "\n");
    return true;
  } catch (error) {
    const message = String(error?.message || error || "");
    if (!ws || ws.readyState !== 1 || /after close|not open|closed/i.test(message)) return false;
    throw error;
  }
}

function commandError(id, code, message, temporary = false) {
  return { id, error: { code, message, temporary } };
}

function normalizeAttachment(ws) {
  const attachment = ws.deserializeAttachment() || {};
  if (!Array.isArray(attachment.channels)) attachment.channels = [];
  return attachment;
}

export class SonalitRealtime extends DurableObject {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ status: "ok", protocol: "centrifuge-json-v2" });
    }
    const origin = request.headers.get("Origin");
    const configuredOrigins = String(this.env.CENTRIFUGO_ALLOWED_ORIGINS || "")
      .split(",").map((value) => value.trim()).filter(Boolean);
    // Capacitor Android WebViews use one of these fixed local origins. Keep
    // the extra entries exact; do not use wildcard origin matching.
    const allowedOrigins = new Set([
      ...configuredOrigins,
      "https://localhost",
      "capacitor://localhost",
    ]);
    if (origin && configuredOrigins.length && !allowedOrigins.has(origin)) {
      return new Response("Origin not allowed", { status: 403 });
    }
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required", { status: 426 });
    }
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      connected: false,
      user: null,
      client: crypto.randomUUID(),
      channels: [],
    });
    return new Response(null, { status: 101, webSocket: client });
  }

  async getSigningSecret() {
    if (typeof this.env.CENTRIFUGO_TOKEN_HMAC_SECRET === "string" && this.env.CENTRIFUGO_TOKEN_HMAC_SECRET) {
      return this.env.CENTRIFUGO_TOKEN_HMAC_SECRET;
    }
    return this.env.SECRETS.getByName("sonalit").getSecret("CENTRIFUGO_TOKEN_HMAC_SECRET");
  }

  async getChannelState(channel) {
    return this.ctx.storage.transaction(async (txn) => {
      let meta = await txn.get("meta:" + channel);
      if (!meta) {
        meta = { epoch: crypto.randomUUID(), offset: 0 };
        await txn.put("meta:" + channel, meta);
      }
      const history = await txn.get("history:" + channel) || [];
      return { meta, history };
    });
  }

  async webSocketMessage(ws, message) {
    const raw = typeof message === "string"
      ? message
      : new TextDecoder().decode(message instanceof ArrayBuffer ? new Uint8Array(message) : message);
    for (const line of raw.split("\n").map((part) => part.trim()).filter(Boolean)) {
      let command;
      try {
        command = JSON.parse(line);
      } catch {
        send(ws, commandError(0, 107, "invalid JSON command"));
        ws.close(4400, "invalid JSON command");
        return;
      }
      try {
        await this.handleCommand(ws, command);
      } catch (error) {
        console.error("Sonalit realtime command failed", error);
        send(ws, commandError(Number(command?.id || 0), 100, "internal server error", true));
      }
    }
  }

  async handleCommand(ws, command) {
    const id = Number(command?.id || 0);
    const requestFields = ["connect", "subscribe", "unsubscribe", "publish", "presence", "presence_stats", "history", "ping", "send", "rpc", "refresh", "sub_refresh"];
    const requestName = requestFields.find((name) => command?.[name] !== undefined);
    if (!requestName && id === 0) return; // Centrifuge pong.
    if (!requestName) {
      send(ws, commandError(id, 107, "command request is missing"));
      return;
    }

    if (requestName === "connect") {
      const secret = await this.getSigningSecret();
      const claims = await verifyHs256Jwt(command.connect?.token, secret);
      if (!claims?.sub) {
        send(ws, commandError(id, 101, "unauthorized"));
        ws.close(4401, "unauthorized");
        return;
      }
      const exp = Number(claims.exp || 0);
      const ttl = exp ? Math.max(1, exp - Math.floor(Date.now() / 1000)) : 0;
      const attachment = {
        connected: true,
        user: String(claims.sub),
        client: crypto.randomUUID(),
        channels: [],
        exp,
      };
      ws.serializeAttachment(attachment);
      send(ws, {
        id,
        connect: {
          client: attachment.client,
          version: "6.7.0",
          expires: Boolean(exp),
          ttl,
          ping: 0,
          pong: false,
        },
      });
      return;
    }

    const attachment = normalizeAttachment(ws);
    if (!attachment.connected || !attachment.user) {
      send(ws, commandError(id, 101, "connection is not authenticated"));
      ws.close(4401, "unauthorized");
      return;
    }

    if (requestName === "subscribe") {
      const channel = String(command.subscribe?.channel || "");
      if (!channel) {
        send(ws, commandError(id, 107, "channel is required"));
        return;
      }
      if (attachment.channels.includes(channel)) {
        send(ws, commandError(id, 105, "already subscribed"));
        return;
      }
      const secret = await this.getSigningSecret();
      const claims = await verifyHs256Jwt(command.subscribe?.token, secret);
      if (!claims || String(claims.sub || "") !== attachment.user || claims.channel !== channel) {
        send(ws, commandError(id, 103, "permission denied"));
        return;
      }

      const { meta, history } = await this.getChannelState(channel);
      const sinceOffset = Number(command.subscribe?.offset || 0);
      const requestedEpoch = String(command.subscribe?.epoch || "");
      const wasRecovering = Boolean(command.subscribe?.recover);
      let recovered = false;
      let publications = [];
      if (wasRecovering && requestedEpoch === meta.epoch && Number.isSafeInteger(sinceOffset) && sinceOffset <= meta.offset) {
        publications = history.filter((publication) => publication.offset > sinceOffset);
        const contiguous = sinceOffset === meta.offset
          || (publications.length > 0
            && publications[0].offset === sinceOffset + 1
            && publications[publications.length - 1].offset === meta.offset);
        recovered = contiguous;
        if (!recovered) publications = [];
      }
      attachment.channels.push(channel);
      ws.serializeAttachment(attachment);
      const exp = Number(claims.exp || 0);
      send(ws, {
        id,
        subscribe: {
          expires: Boolean(exp),
          ttl: exp ? Math.max(1, exp - Math.floor(Date.now() / 1000)) : 0,
          recoverable: true,
          epoch: meta.epoch,
          publications,
          recovered,
          offset: recovered ? sinceOffset : meta.offset,
          positioned: true,
          was_recovering: wasRecovering,
        },
      });
      return;
    }

    if (requestName === "unsubscribe") {
      const channel = String(command.unsubscribe?.channel || "");
      attachment.channels = attachment.channels.filter((item) => item !== channel);
      ws.serializeAttachment(attachment);
      send(ws, { id, unsubscribe: {} });
      return;
    }

    if (requestName === "refresh") {
      const secret = await this.getSigningSecret();
      const claims = await verifyHs256Jwt(command.refresh?.token, secret);
      if (!claims?.sub || String(claims.sub) !== attachment.user) {
        send(ws, commandError(id, 101, "unauthorized"));
        return;
      }
      attachment.exp = Number(claims.exp || 0);
      ws.serializeAttachment(attachment);
      const ttl = attachment.exp ? Math.max(1, attachment.exp - Math.floor(Date.now() / 1000)) : 0;
      send(ws, { id, refresh: { expires: Boolean(attachment.exp), ttl } });
      return;
    }

    if (requestName === "sub_refresh") {
      const channel = String(command.sub_refresh?.channel || "");
      const secret = await this.getSigningSecret();
      const claims = await verifyHs256Jwt(command.sub_refresh?.token, secret);
      if (!attachment.channels.includes(channel) || !claims
        || String(claims.sub || "") !== attachment.user || claims.channel !== channel) {
        send(ws, commandError(id, 103, "permission denied"));
        return;
      }
      const ttl = claims.exp ? Math.max(1, Number(claims.exp) - Math.floor(Date.now() / 1000)) : 0;
      send(ws, { id, sub_refresh: { expires: Boolean(claims.exp), ttl } });
      return;
    }

    if (requestName === "history") {
      const channel = String(command.history?.channel || "");
      if (!attachment.channels.includes(channel)) {
        send(ws, commandError(id, 103, "permission denied"));
        return;
      }
      const { meta, history } = await this.getChannelState(channel);
      const since = command.history?.since;
      if (since?.epoch && since.epoch !== meta.epoch) {
        send(ws, commandError(id, 112, "unrecoverable position"));
        return;
      }
      if (command.history?.reverse && since && Number(since.offset || 0) === 0) {
        send(ws, commandError(id, 107, "bad request"));
        return;
      }
      let publications = since ? history.filter((item) => item.offset > Number(since.offset || 0)) : history;
      const limit = Number(command.history?.limit ?? 100);
      if (limit === 0) publications = [];
      else if (limit > 0) publications = publications.slice(-Math.min(limit, 100));
      else publications = publications.slice(-100);
      if (command.history?.reverse) publications = [...publications].reverse();
      send(ws, { id, history: { publications, epoch: meta.epoch, offset: meta.offset } });
      return;
    }

    if (requestName === "presence" || requestName === "presence_stats") {
      const channel = String(command[requestName]?.channel || "");
      if (!attachment.channels.includes(channel)) {
        send(ws, commandError(id, 103, "permission denied"));
        return;
      }
      const presence = {};
      for (const socket of this.ctx.getWebSockets()) {
        const state = normalizeAttachment(socket);
        if (state.connected && state.channels.includes(channel)) {
          presence[state.client] = { user: state.user, client: state.client };
        }
      }
      if (requestName === "presence") send(ws, { id, presence: { presence } });
      else send(ws, { id, presence_stats: { num_clients: Object.keys(presence).length, num_users: new Set(Object.values(presence).map((item) => item.user)).size } });
      return;
    }

    if (requestName === "send") return;
    if (requestName === "publish") {
      send(ws, commandError(id, 103, "client publish is not permitted"));
      return;
    }
    if (requestName === "ping" || requestName === "rpc") {
      send(ws, commandError(id, 104, "method not found"));
      return;
    }
  }

  async publish(channel, data) {
    if (typeof channel !== "string" || !channel || channel.length > 1024) throw new Error("Invalid realtime channel");
    const encoded = JSON.stringify(data ?? null);
    if (encoded.length > 65536) throw new Error("Realtime publication exceeds 64 KB");
    const publication = await this.ctx.storage.transaction(async (txn) => {
      let meta = await txn.get("meta:" + channel);
      if (!meta) meta = { epoch: crypto.randomUUID(), offset: 0 };
      const history = await txn.get("history:" + channel) || [];
      meta.offset += 1;
      const nextPublication = { data: data ?? null, offset: meta.offset, epoch: meta.epoch };
      history.push(nextPublication);
      await txn.put("meta:" + channel, meta);
      await txn.put("history:" + channel, history.slice(-100));
      return nextPublication;
    });
    for (const ws of this.ctx.getWebSockets()) {
      const attachment = normalizeAttachment(ws);
      if (attachment.connected && attachment.channels.includes(channel)) {
        try { send(ws, { push: { channel, pub: publication } }); }
        catch (error) { console.warn("Realtime websocket publish failed", error); }
      }
    }
    return { result: {} };
  }

  async historyRemove(channel) {
    if (typeof channel !== "string" || !channel) throw new Error("Invalid realtime channel");
    await this.ctx.storage.transaction(async (txn) => {
      const meta = { epoch: crypto.randomUUID(), offset: 0 };
      await txn.put("meta:" + channel, meta);
      await txn.put("history:" + channel, []);
    });
    for (const ws of this.ctx.getWebSockets()) {
      const attachment = normalizeAttachment(ws);
      if (attachment.channels.includes(channel)) {
        attachment.channels = attachment.channels.filter((item) => item !== channel);
        ws.serializeAttachment(attachment);
        try { send(ws, { push: { channel, unsubscribe: { code: 2502, reason: "state invalidated" } } }); }
        catch (error) { console.warn("Realtime history invalidation failed", error); }
      }
    }
    return { result: {} };
  }

  async unsubscribeUser(user, channel) {
    const userId = String(user || "");
    if (!userId || typeof channel !== "string" || !channel) throw new Error("Invalid realtime unsubscribe target");
    for (const ws of this.ctx.getWebSockets()) {
      const attachment = normalizeAttachment(ws);
      if (attachment.user === userId && attachment.channels.includes(channel)) {
        attachment.channels = attachment.channels.filter((item) => item !== channel);
        ws.serializeAttachment(attachment);
        try { send(ws, { push: { channel, unsubscribe: { code: 2000, reason: "server unsubscribe" } } }); }
        catch (error) { console.warn("Realtime user unsubscribe failed", error); }
      }
    }
    return { result: {} };
  }

  webSocketClose(ws) {
    try { ws.close(); } catch {}
  }

  webSocketError(ws, error) {
    console.warn("Sonalit realtime websocket error", error);
    try { ws.close(1011, "realtime error"); } catch {}
  }
}
