export const GPS_FIX_STALE_AFTER_MS = 5 * 60 * 1000;
export const DEVICE_PRESENCE_STALE_AFTER_MS = 20 * 60 * 1000;
const ALLOWED_FUTURE_CLOCK_SKEW_MS = 60 * 1000;

export function latestTimestamp(...values: Array<string | null | undefined>): string | undefined {
  let latestValue: string | undefined;
  let latestTime = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (typeof value !== 'string' || !value.trim()) continue;
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > latestTime) {
      latestTime = parsed;
      latestValue = value;
    }
  }
  return latestValue;
}

function isTimestampFresh(value: string | null | undefined, maxAgeMs: number, now = Date.now()): boolean {
  if (typeof value !== 'string' || !value.trim()) return false;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;
  const ageMs = now - timestamp;
  return ageMs >= -ALLOWED_FUTURE_CLOCK_SKEW_MS && ageMs <= maxAgeMs;
}

/** A position is current only while its actual GPS fix is at most five minutes old. */
export function isGpsFixFresh(lastFixAt: string | null | undefined, now = Date.now()): boolean {
  return isTimestampFresh(lastFixAt, GPS_FIX_STALE_AFTER_MS, now);
}

/** Device presence follows its newest heartbeat, telemetry or location contact. */
export function isDeviceSeenRecently(lastSeenAt: string | null | undefined, now = Date.now()): boolean {
  return isTimestampFresh(lastSeenAt, DEVICE_PRESENCE_STALE_AFTER_MS, now);
}
