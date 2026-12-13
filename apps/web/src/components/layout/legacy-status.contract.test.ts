import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const legacyLayout = readFileSync(
  new URL('../../../../../frontend/src/components/Layout.jsx', import.meta.url),
  'utf8',
);

describe('legacy frontend operational status truth contract', () => {
  it('does not present a ping attempt as a successful LIVE connection', () => {
    expect(legacyLayout).toContain("fetch('/health'");
    expect(legacyLayout).toContain('if (!response.ok)');
    expect(legacyLayout).toContain("setApiState(navigator.onLine ? 'unknown' : 'offline')");
    expect(legacyLayout).not.toContain('LIVE{latency');
  });

  it('requires database, Redis and partition health before reporting API health OK', () => {
    expect(legacyLayout).toContain("health.database === 'ok'");
    expect(legacyLayout).toContain("health.redis === 'ok'");
    expect(legacyLayout).toContain('health.partitions_ok === true');
    expect(legacyLayout).toContain("'API HEALTH OK'");
    expect(legacyLayout).toContain("'API DEGRADED'");
    expect(legacyLayout).toContain("'API RESPONDING · HEALTH INCOMPLETE'");
  });

  it('distinguishes alert-list coverage from whole-system health', () => {
    expect(legacyLayout).toContain('NO CRITICAL ALERTS IN LOADED LIST');
    expect(legacyLayout).toContain('ALERT DATA UNAVAILABLE');
    expect(legacyLayout).not.toContain('ALL SYSTEMS NOMINAL');
  });

  it('keeps time metadata explicitly local and does not relabel it as connectivity', () => {
    expect(legacyLayout).toContain('· LOCAL');
    expect(legacyLayout).not.toContain('LIVE ·');
  });
});
