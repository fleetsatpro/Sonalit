'use strict';

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  globalQuery: jest.fn(),
}));
jest.mock('../../src/utils/telegramMtproto', () => ({
  fetchChannelMessages: jest.fn(),
  isConfigured: jest.fn(() => false),
  fetchPublicChannelPreview: jest.fn(),
  disconnect: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../src/utils/aiClient', () => ({
  hasAnyProvider: jest.fn(() => false),
  hasAnthropic: jest.fn(() => false),
  hasGroqFallback: jest.fn(() => false),
}));
jest.mock('../../src/utils/geocode', () => ({ geocodePlace: jest.fn() }));
jest.mock('../../src/utils/countryContinent', () => ({ continentForCountry: jest.fn() }));
jest.mock('../../src/realtime/centrifugo', () => ({ publish: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));

const { query, globalQuery } = require('../../src/config/database');
const telegramMtproto = require('../../src/utils/telegramMtproto');
const { runOsintSweep } = require('../../src/utils/riskOsint');

describe('Risk OSINT tenant enumeration under Cloudflare RLS', () => {
  const originalFetch = global.fetch;
  const originalChannels = process.env.RISK_INTEL_TELEGRAM_CHANNELS;
  const originalFeeds = process.env.RISK_INTEL_EXTRA_RSS_FEEDS;
  const originalAcledUsername = process.env.ACLED_USERNAME;
  const originalAcledPassword = process.env.ACLED_PASSWORD;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.RISK_INTEL_TELEGRAM_CHANNELS = '[]';
    process.env.RISK_INTEL_EXTRA_RSS_FEEDS = '[]';
    delete process.env.ACLED_USERNAME;
    delete process.env.ACLED_PASSWORD;
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
    globalQuery.mockResolvedValue({ rows: [
      { org_id: '00000000-0000-0000-0000-000000000001' },
      { org_id: '11111111-1111-1111-1111-111111111111' },
    ] });
    query.mockResolvedValue({ rows: [] });
    telegramMtproto.disconnect.mockResolvedValue(undefined);
  });

  afterAll(() => {
    global.fetch = originalFetch;
    if (originalChannels === undefined) delete process.env.RISK_INTEL_TELEGRAM_CHANNELS;
    else process.env.RISK_INTEL_TELEGRAM_CHANNELS = originalChannels;
    if (originalFeeds === undefined) delete process.env.RISK_INTEL_EXTRA_RSS_FEEDS;
    else process.env.RISK_INTEL_EXTRA_RSS_FEEDS = originalFeeds;
    if (originalAcledUsername === undefined) delete process.env.ACLED_USERNAME;
    else process.env.ACLED_USERNAME = originalAcledUsername;
    if (originalAcledPassword === undefined) delete process.env.ACLED_PASSWORD;
    else process.env.ACLED_PASSWORD = originalAcledPassword;
  });

  test('enumerates tenant IDs via the security-definer registry, then reads risk zones inside each tenant context', async () => {
    const result = await runOsintSweep();

    expect(globalQuery).toHaveBeenCalledTimes(1);
    expect(globalQuery.mock.calls[0][0]).toContain('public.sonalit_list_active_org_ids()');
    expect(globalQuery.mock.calls[0][0]).not.toContain('FROM risk_zones');

    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][0]).toContain('FROM risk_zones');
    expect(query.mock.calls[0][1]).toEqual(['00000000-0000-0000-0000-000000000001']);
    expect(query.mock.calls[1][1]).toEqual(['11111111-1111-1111-1111-111111111111']);
    expect(result.zonesChecked).toBe(0);
  });
});
