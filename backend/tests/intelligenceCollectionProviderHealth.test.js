'use strict';

describe('GDELT collection provider health', () => {
  let fetchGdelt;
  let fetchMock;
  beforeEach(() => {
    jest.resetModules();
    fetchMock = jest.fn();
    jest.spyOn(global, 'fetch').mockImplementation(fetchMock);
    ({ fetchGdelt } = require('../src/utils/collectionFabric'));
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  test('an upstream 429 fails the collection run instead of being recorded as a successful empty run', async () => {
    fetchMock.mockResolvedValue({ status: 429, ok: false });
    await expect(fetchGdelt('security events')).rejects.toThrow('GDELT rate limited; circuit opened');
    await expect(fetchGdelt('security events')).rejects.toThrow('GDELT cooldown active after a previous provider failure');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('bounds broad watchlist queries and requests a small newest-first article window', async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      headers: { get: () => 'application/json; charset=utf-8' },
      json: async () => ({
        articles: [{
          url: 'https://example.com/story',
          title: 'A regional security update',
          seendate: '20261209120000',
          language: 'English'
        }]
      })
    });
    const terms = Array.from({ length: 12 }, (_, i) => '"regional security topic ' + i + '"');
    const items = await fetchGdelt('(' + terms.join(' OR ') + ')');
    const requested = new URL(fetchMock.mock.calls[0][0]);
    expect(requested.searchParams.get('mode')).toBe('ArtList');
    expect(requested.searchParams.get('sort')).toBe('DateDesc');
    expect(requested.searchParams.get('maxrecords')).toBe('25');
    expect(requested.searchParams.get('timespan')).toBe('24h');
    expect(requested.searchParams.get('query').length).toBeLessThanOrEqual(320);
    expect(items).toHaveLength(1);
    expect(items[0].url).toBe('https://example.com/story');
  });

  test('rejects provider HTML or plain-text error bodies instead of accepting empty results', async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      headers: { get: () => 'text/plain; charset=utf-8' },
      text: async () => 'The query exceeded provider limits'
    });
    await expect(fetchGdelt('security events')).rejects.toThrow('GDELT returned a non-JSON response');
  });

  test('an upstream HTTP error propagates to the collection-run failure handler', async () => {
    fetchMock.mockResolvedValue({ status: 503, ok: false });
    await expect(fetchGdelt('security events')).rejects.toThrow('GDELT HTTP 503');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
