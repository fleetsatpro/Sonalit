import { describe, expect, it } from 'vitest';
import { getIntelSourceRunState } from './intelligenceSourceHealth.js';

const now = Date.parse('2026-12-10T03:00:00.000Z');
const recentObservation = {
  metrics: {
    observations_24h: 4,
    observations_total: 20,
    latest_observation: '2026-12-10T02:55:00.000Z',
  },
};
const recentSuccess = {
  health: {
    status: 'success',
    error_count: 0,
    started_at: '2026-12-10T02:50:00.000Z',
    finished_at: '2026-12-10T02:51:00.000Z',
  },
};

const source = (extra: Record<string, unknown> = {}) => ({
  active: true,
  metadata: {},
  ...extra,
});

describe('Intel source run-state truthfulness', () => {
  it('shows recent stored observations without claiming a verified provider run', () => {
    const result = getIntelSourceRunState(source(), recentObservation, now);
    expect(result.label).toBe('OBSERVATIONS · RUN UNVERIFIED');
    expect(result.tone).toBe('warning');
    expect(result.explanation).toContain('provider health is not verified');
  });

  it('puts an active source with no run and no recent observations into needs-attention state', () => {
    const result = getIntelSourceRunState(source(), { health: null, metrics: { observations_24h: 0, observations_total: 0 } }, now);
    expect(result.label).toBe('NO VERIFIED RUN');
    expect(result.tone).toBe('warning');
  });

  it('distinguishes historical observations from fresh observation flow', () => {
    const result = getIntelSourceRunState(source(), {
      health: null,
      metrics: {
        observations_24h: 0,
        observations_total: 12,
        latest_observation: '2026-12-08T02:00:00.000Z',
      },
    }, now);
    expect(result.label).toBe('NO RECENT OBSERVATIONS');
    expect(result.tone).toBe('warning');
  });

  it('does not let fresh observations mask a failed provider run', () => {
    const result = getIntelSourceRunState(source(), {
      ...recentObservation,
      health: { status: 'failed', error_count: 1, error_message: 'HTTP 429' },
    }, now);
    expect(result.label).toBe('LATEST RUN FAILED');
    expect(result.tone).toBe('danger');
    expect(result.explanation).toContain('Persisted observations are still arriving');
  });

  it('marks a recent successful provider run as healthy', () => {
    const result = getIntelSourceRunState(source(), recentSuccess, now);
    expect(result.label).toBe('RECENT RUN SUCCEEDED');
    expect(result.tone).toBe('healthy');
  });

  it('keeps a stale provider run in warning state even when observations continue', () => {
    const result = getIntelSourceRunState(source(), {
      health: { status: 'success', error_count: 0, finished_at: '2026-12-08T02:00:00.000Z' },
      ...recentObservation,
    }, now);
    expect(result.label).toBe('STALE RUN · OBSERVATIONS FLOWING');
    expect(result.tone).toBe('warning');
  });

  it('does not mark a success with a missing or future timestamp healthy', () => {
    const missing = getIntelSourceRunState(source(), { health: { status: 'success' } }, now);
    const future = getIntelSourceRunState(source(), {
      health: { status: 'success', finished_at: '2026-12-10T04:00:00.000Z' },
    }, now);
    expect(missing.tone).toBe('warning');
    expect(future.tone).toBe('warning');
  });

  it('keeps discovery and inactive registry records out of source failure counts', () => {
    const discovery = getIntelSourceRunState(source({ metadata: { role: 'discovery' } }), null, now);
    const inactive = getIntelSourceRunState(source({ active: false }), null, now);
    expect(discovery.tone).toBe('neutral');
    expect(discovery.label).toBe('DISCOVERY / LINK-OUT');
    expect(inactive.tone).toBe('neutral');
    expect(inactive.label).toBe('INACTIVE');
  });

  it('keeps an unconfigured authorised bridge visibly pending', () => {
    const result = getIntelSourceRunState(source({ metadata: { authorized_only: true, configured: false } }), null, now);
    expect(result.label).toBe('AUTHORISED FEED PENDING');
    expect(result.tone).toBe('warning');
  });
});
