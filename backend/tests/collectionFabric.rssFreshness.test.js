'use strict';

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  pool: { connect: jest.fn() }
}));
jest.mock('../src/utils/tenantContext', () => ({
  runWithOrgContext: jest.fn((_orgId, callback) => callback())
}));
jest.mock('../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));
jest.mock('../src/utils/intelligenceGeography', () => ({
  normalizeCountryCode: jest.fn(() => null),
  inferCountryCodeFromItem: jest.fn(() => null),
  inferCountryCodeFromText: jest.fn(() => null)
}));
jest.mock('../src/utils/publicResearchFetch', () => ({
  safeFetchPublicResearch: jest.fn(),
  MAX_RESPONSE_BYTES: 2 * 1024 * 1024
}));

const { safeFetchPublicResearch } = require('../src/utils/publicResearchFetch');
const {
  fetchRss,
  isFreshRssPublication,
  RSS_MAX_AGE_DAYS
} = require('../src/utils/collectionFabric');

describe('Collection Fabric RSS publication freshness', () => {
  const day = 24 * 60 * 60 * 1000;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('enforces the strict 14-day window and five-minute future tolerance', () => {
    const now = Date.parse('2026-12-11T04:30:00.000Z');
    expect(RSS_MAX_AGE_DAYS).toBe(14);
    expect(isFreshRssPublication(new Date(now).toISOString(), now)).toBe(true);
    expect(isFreshRssPublication(new Date(now - 14 * day).toISOString(), now)).toBe(true);
    expect(isFreshRssPublication(new Date(now - 14 * day - 1).toISOString(), now)).toBe(false);
    expect(isFreshRssPublication(new Date(now + 5 * 60 * 1000).toISOString(), now)).toBe(true);
    expect(isFreshRssPublication(new Date(now + 5 * 60 * 1000 + 1).toISOString(), now)).toBe(false);
  });

  test('rejects missing and unparsable publication timestamps', () => {
    const now = Date.parse('2026-12-11T04:30:00.000Z');
    expect(isFreshRssPublication(null, now)).toBe(false);
    expect(isFreshRssPublication('', now)).toBe(false);
    expect(isFreshRssPublication('not-a-date', now)).toBe(false);
  });

  test('only returns valid recent RSS items and skips stale or undated archive entries', async () => {
    const recent = new Date(Date.now() - 2 * day).toUTCString();
    const stale = new Date(Date.now() - 20 * day).toUTCString();
    const future = new Date(Date.now() + 6 * 60 * 1000).toUTCString();
    const xml = `<?xml version="1.0"?>
      <rss><channel>
        <item><title>Fresh published report</title><link>https://publisher.test/fresh</link><pubDate>${recent}</pubDate></item>
        <item><title>Old archived report</title><link>https://publisher.test/old</link><pubDate>${stale}</pubDate></item>
        <item><title>Undated archived report</title><link>https://publisher.test/undated</link></item>
        <item><title>Invalid date report</title><link>https://publisher.test/invalid</link><pubDate>not-a-date</pubDate></item>
        <item><title>Future dated report</title><link>https://publisher.test/future</link><pubDate>${future}</pubDate></item>
      </channel></rss>`;

    safeFetchPublicResearch.mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => xml
    });

    const items = await fetchRss('https://publisher.test/feed.xml');

    expect(safeFetchPublicResearch).toHaveBeenCalledWith(
      'https://publisher.test/feed.xml',
      expect.objectContaining({ timeoutMs: expect.any(Number), maxBytes: 2 * 1024 * 1024 })
    );
    expect(items.map(item => item.title)).toEqual(['Fresh published report']);
    expect(items[0].published_at).toBeTruthy();
  });
});
