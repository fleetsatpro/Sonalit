'use strict';

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  globalQuery: jest.fn()
}));
jest.mock('../src/utils/tenantContext', () => ({
  runWithOrgContext: jest.fn((_orgId, callback) => callback())
}));
jest.mock('../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));
jest.mock('../src/utils/intelligenceTriage', () => ({
  plainText: (value, limit = 6000) => String(value ?? '').slice(0, limit),
  incidentCategory: () => 'other',
  securityRelevance: () => 'not_security_relevant'
}));

const {
  isPublisherRssFresh,
  PUBLISHER_RSS_MAX_AGE_DAYS
} = require('../src/utils/intelligenceNewsMesh');

describe('News Mesh RSS publication freshness', () => {
  const now = Date.parse('2026-12-11T04:00:00.000Z');
  const day = 24 * 60 * 60 * 1000;

  test('uses a strict 14-day publication window', () => {
    expect(PUBLISHER_RSS_MAX_AGE_DAYS).toBe(14);
    expect(isPublisherRssFresh(new Date(now).toISOString(), now)).toBe(true);
    expect(isPublisherRssFresh(new Date(now - 14 * day).toISOString(), now)).toBe(true);
    expect(isPublisherRssFresh(new Date(now - 14 * day - 1).toISOString(), now)).toBe(false);
  });

  test('rejects missing and unparsable publication timestamps', () => {
    expect(isPublisherRssFresh(null, now)).toBe(false);
    expect(isPublisherRssFresh('', now)).toBe(false);
    expect(isPublisherRssFresh('not-a-publication-date', now)).toBe(false);
  });

  test('allows only a five-minute future-clock tolerance', () => {
    expect(isPublisherRssFresh(new Date(now + 5 * 60 * 1000).toISOString(), now)).toBe(true);
    expect(isPublisherRssFresh(new Date(now + 5 * 60 * 1000 + 1).toISOString(), now)).toBe(false);
  });
});
