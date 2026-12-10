export const GPS_FIX_STALE_AFTER_MS = 5 * 60 * 1000;
export const DEVICE_PRESENCE_STALE_AFTER_MS = 10 * 60 * 1000;
const ALLOWED_FUTURE_CLOCK_SKEW_MS = 60 * 1000;
function isTimestampFresh(value: string | null | undefined, maxAgeMs: number, now = Date.now()): boolean {
  if (typeof value !== 'string' || !value.trim()) return false;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;
  const ageMs = now - timestamp;
  return ageMs >= -ALLOWED_FUTURE_CLOCK_SKEW_MS && ageMs <= maxAgeMs;
}
export function isGpsFixFresh(lastFixAt: string | null | undefined, now = Date.now()): boolean {
  return isTimestampFresh(lastFixAt, GPS_FIX_STALE_AFTER_MS, now);
}
export function isDeviceSeenRecently(lastSeenAt: string | null | undefined, now = Date.now()): boolean {
  return isTimestampFresh(lastSeenAt, DEVICE_PRESENCE_STALE_AFTER_MS, now);
}
