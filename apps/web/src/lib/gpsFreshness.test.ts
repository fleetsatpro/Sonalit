import { describe, expect, it } from 'vitest';
import { DEVICE_PRESENCE_STALE_AFTER_MS, GPS_FIX_STALE_AFTER_MS, isDeviceSeenRecently, isGpsFixFresh } from './gpsFreshness.js';
const NOW = Date.parse('2026-12-10T13:00:00.000Z');
const atAge = (ageMs: number) => new Date(NOW - ageMs).toISOString();
describe('Guardian GPS and device freshness', () => {
  it('treats a GPS fix within five minutes as fresh', () => {
    expect(isGpsFixFresh(atAge(GPS_FIX_STALE_AFTER_MS), NOW)).toBe(true);
    expect(isGpsFixFresh(atAge(30_000), NOW)).toBe(true);
  });
  it('marks a GPS fix older than five minutes stale', () => {
    expect(isGpsFixFresh(atAge(GPS_FIX_STALE_AFTER_MS + 1), NOW)).toBe(false);
  });
  it('tracks device presence independently of GPS fix freshness', () => {
    const recentHeartbeat = atAge(8 * 60 * 1000);
    expect(isDeviceSeenRecently(recentHeartbeat, NOW)).toBe(true);
    expect(isGpsFixFresh(recentHeartbeat, NOW)).toBe(false);
  });
  it('marks a device offline after ten minutes without activity', () => {
    expect(isDeviceSeenRecently(atAge(DEVICE_PRESENCE_STALE_AFTER_MS + 1), NOW)).toBe(false);
  });
  it('fails closed for missing, blank and invalid timestamps', () => {
    for (const value of [null, undefined, '', 'not-a-date']) {
      expect(isGpsFixFresh(value, NOW)).toBe(false);
      expect(isDeviceSeenRecently(value, NOW)).toBe(false);
    }
  });
  it('tolerates small clock skew but rejects implausibly future timestamps', () => {
    expect(isGpsFixFresh(new Date(NOW + 30_000).toISOString(), NOW)).toBe(true);
    expect(isGpsFixFresh(new Date(NOW + 61_000).toISOString(), NOW)).toBe(false);
  });
});
