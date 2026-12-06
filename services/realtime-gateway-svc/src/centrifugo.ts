import { config } from './config.js';

export async function publishToCentrifugo(channel: string, data: unknown): Promise<void> {
  const res = await fetch(`${config.CENTRIFUGO_API_URL}/api/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `apikey ${config.CENTRIFUGO_API_KEY}`,
    },
    body: JSON.stringify({ channel, data }),
    signal: AbortSignal.timeout(5_000),
  });

  let payload: { result?: Record<string, unknown>; error?: { code?: number; message?: string } } | null = null;
  try {
    payload = await res.json() as { result?: Record<string, unknown>; error?: { code?: number; message?: string } };
  } catch {
    // A successful HTTP response must still have a valid Centrifugo response body.
  }
  const hasResult = Boolean(payload && Object.prototype.hasOwnProperty.call(payload, 'result')
    && payload.result && typeof payload.result === 'object' && !Array.isArray(payload.result));
  if (!res.ok || !hasResult || payload?.error) {
    const detail = payload?.error
      ? `Centrifugo error ${payload.error.code ?? 'unknown'}: ${payload.error.message ?? 'unknown error'}`
      : 'invalid or missing Centrifugo result';
    throw new Error(`Publish to channel ${channel} failed (HTTP ${res.status}): ${detail}`);
  }
}
