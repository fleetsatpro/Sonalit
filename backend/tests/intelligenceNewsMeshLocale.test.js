const {
  googleNewsLocale,
  googleNewsUrl,
  NEWS_COUNTRY_LOCALES,
} = require('../src/utils/intelligenceNewsMeshLocale');

describe('News Mesh country locale resolution', () => {
  test('uses the intended country locale for every configured coverage country', () => {
    const expected = ['KE', 'SO', 'ET', 'UG', 'TZ', 'RW', 'BI', 'SS', 'DJ', 'ER', 'SD', 'CD'];
    expect(Object.keys(NEWS_COUNTRY_LOCALES).sort()).toEqual([...expected].sort());
    for (const countryCode of expected) {
      expect(googleNewsLocale(countryCode)).toBe(countryCode);
    }
  });

  test('normalizes country-code casing and surrounding whitespace', () => {
    expect(googleNewsLocale(' bi ')).toBe('BI');
    expect(googleNewsLocale('cd')).toBe('CD');
  });

  test('falls back to Kenya only for unknown or missing codes', () => {
    expect(googleNewsLocale('ZZ')).toBe('KE');
    expect(googleNewsLocale(null)).toBe('KE');
    expect(googleNewsLocale('')).toBe('KE');
  });

  test('builds an RSS URL with the selected country in all locale parameters', () => {
    expect(googleNewsUrl('Burundi security', 'BI')).toBe(
      'https://news.google.com/rss/search?q=Burundi%20security&hl=en-BI&gl=BI&ceid=BI:en',
    );
    expect(googleNewsUrl('DR Congo', 'CD')).toContain('&hl=en-CD&gl=CD&ceid=CD:en');
  });
});
