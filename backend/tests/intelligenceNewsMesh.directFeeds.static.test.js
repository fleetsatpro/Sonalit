const { readFileSync } = require('fs');
const { join } = require('path');

const mesh = readFileSync(join(__dirname, '../src/utils/intelligenceNewsMesh.js'), 'utf8');
const regional = readFileSync(join(__dirname, '../src/utils/regionalIncidentFabric.js'), 'utf8');

describe('independent Rwanda and Tanzania intelligence sources', () => {
  test('News Mesh keeps direct publisher feeds for Tanzania and Rwanda', () => {
    expect(mesh).toContain("TZ:[");
    expect(mesh).toContain("TZ:['dailynews.co.tz','thecitizen.co.tz','ippmedia.com']");
    expect(mesh).toContain("https://tanzaniainvest.com/feed");
    expect(mesh).not.toContain("https://dailynews.co.tz/?format=feed&type=rss");
    expect(mesh).not.toContain("https://www.thecitizen.co.tz/tanzania/rss.xml");
    expect(mesh).toContain("https://tanzaniainvest.com/feed");
    expect(mesh).toContain("RW:[");
    expect(mesh).toContain("https://www.newtimes.co.rw/rssFeed/14");
    expect(mesh).not.toContain("https://realrwanda.rw/en/rss/category/rwanda");
    expect(mesh).toContain("https://theupdate.co.rw/rss/category/security");
    expect(mesh).toContain("https://www.rfi.fr/en/tag/rwanda/rss");
  });

  test('News Mesh bounds direct publisher RSS to recent items and Google News discovery to 14 days', () => {
    expect(mesh).toContain('const PUBLISHER_RSS_MAX_AGE_DAYS=14;');
    expect(mesh).toContain('isPublisherRssFresh(item.published_at)');
    expect(mesh).toContain('if(!publishedAt)return false;');
    expect(mesh).toContain("task.discovery!=='google-news-rss'");
    expect(mesh).toContain("task.discovery!=='publisher-rss'");
    expect(mesh).toContain('when:14d');
    expect(mesh).toContain('isPublisherRssFresh');
  });

  test('publisher feed evidence retains direct-source provenance and country attribution', () => {
    expect(mesh).toContain("discovery:'publisher-rss'");
    expect(mesh).toContain("country_attribution:task.discovery==='publisher-rss'?'direct_publisher_feed':'local_news_mesh_scope'");
    expect(mesh).toContain("source_endpoint:task.url");
  });

  test('Rwanda Google News discovery uses a supported neighbouring edition', () => {
    expect(mesh).toMatch(/country==='RW'\s*\?\s*'KE'/);
    expect(mesh).not.toMatch(/country==='RW'\s*\?\s*'RW'/);
  });

  test('Regional Incident Fabric prefers direct feeds and retains a Google News fallback', () => {
    expect(regional).toContain("url:GOOGLE_RSS('site:dailynews.co.tz Tanzania incident OR security','TZ','en-TZ')");
    expect(regional).toContain("url:'https://tanzaniainvest.com/feed'");
    expect(regional).not.toContain("url:'https://dailynews.co.tz/?format=feed&type=rss'");
    expect(regional).not.toContain("url:'https://www.thecitizen.co.tz/tanzania/rss.xml'");
    expect(regional).toContain("url:'https://www.newtimes.co.rw/rssFeed/14'");
    expect(regional).toContain("url:'https://realrwanda.rw/en/rss/category/rwanda'");
    expect(regional).toContain("url:'https://theupdate.co.rw/rss/category/security'");
    expect(regional).toContain("url:'https://www.rfi.fr/en/tag/rwanda/rss'");
    expect(regional).toMatch(/async function fetchRss\(feed\)[\s\S]*feed\.fallback_url/);
    expect(regional).toContain('const TIMEOUT_MS=15000,MAX_ITEMS=100,RSS_MAX_AGE_DAYS=14;');
    expect(regional).toContain('publishedMs>=nowMs-RSS_MAX_AGE_DAYS*24*60*60*1000');
    expect(regional).toContain('if(!i.published_at)return false;');
    expect(regional).toContain('publishedMs<=nowMs+5*60*1000');
  });
});
