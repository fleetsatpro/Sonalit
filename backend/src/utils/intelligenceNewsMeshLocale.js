const NEWS_COUNTRY_LOCALES = Object.freeze({
  KE: 'KE',
  SO: 'SO',
  ET: 'ET',
  UG: 'UG',
  TZ: 'TZ',
  RW: 'RW',
  BI: 'BI',
  SS: 'SS',
  DJ: 'DJ',
  ER: 'ER',
  SD: 'SD',
  CD: 'CD',
});

function googleNewsLocale(countryCode) {
  const normalized = String(countryCode || '').trim().toUpperCase();
  return NEWS_COUNTRY_LOCALES[normalized] || 'KE';
}

function googleNewsUrl(queryText, countryCode) {
  const gl = googleNewsLocale(countryCode);
  return `https://news.google.com/rss/search?q=${encodeURIComponent(String(queryText || ''))}&hl=en-${gl}&gl=${gl}&ceid=${gl}:en`;
}

module.exports = { googleNewsLocale, googleNewsUrl, NEWS_COUNTRY_LOCALES };
