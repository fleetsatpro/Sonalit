'use strict';

jest.mock('../src/config/database',()=>({query:jest.fn(),globalQuery:jest.fn()}));
jest.mock('../src/utils/tenantContext',()=>({runWithOrgContext:(_orgId,work)=>work()}));
jest.mock('../src/utils/telegramMtproto',()=>({
  fetchChannelMessages:jest.fn(async()=>[]),
  fetchPublicChannelPreview:jest.fn(async()=>[]),
  isConfigured:jest.fn(()=>false),
}));
jest.mock('../src/utils/logger',()=>({info:jest.fn(),warn:jest.fn(),error:jest.fn()}));

describe('regional GDELT discovery query',()=>{
  let fetchMock;
  let fetchGdelt;
  let buildGdeltQuery;
  let GDELT_QUERY_MAX_LENGTH;
  let rotateSources;
  let RSS_FEEDS;

  beforeEach(()=>{
    jest.resetModules();
    fetchMock=jest.fn();
    jest.spyOn(global,'fetch').mockImplementation(fetchMock);
    ({fetchGdelt,buildGdeltQuery,GDELT_QUERY_MAX_LENGTH,rotateSources,RSS_FEEDS}=require('../src/utils/regionalIncidentFabric'));
  });

  afterEach(()=>{
    jest.restoreAllMocks();
  });

  test('rotates four interleaved RSS publishers per half-hour and covers the registry in sixteen buckets',()=>{
    expect(RSS_FEEDS).toHaveLength(64);
    const batches=Array.from({length:16},(_,bucket)=>rotateSources(RSS_FEEDS,4,bucket));
    for(const batch of batches){
      expect(batch).toHaveLength(4);
      expect(new Set(batch.map(feed=>feed.name)).size).toBe(4);
    }
    expect(batches[0].map(feed=>RSS_FEEDS.indexOf(feed))).toEqual([0,16,32,48]);
    const selectedIndexes=batches.flat().map(feed=>RSS_FEEDS.indexOf(feed));
    expect(new Set(selectedIndexes).size).toBe(64);
    expect(selectedIndexes.slice().sort((a,b)=>a-b)).toEqual(Array.from({length:64},(_,index)=>index));
  });

  test('query stays short and uses separate, non-nested geography and incident OR groups',()=>{
    const query=buildGdeltQuery();
    expect(query.length).toBeLessThanOrEqual(GDELT_QUERY_MAX_LENGTH);
    expect(GDELT_QUERY_MAX_LENGTH).toBe(240);
    expect(query).toMatch(/^\([^()]+\) \([^()]+\)$/);
    expect((query.match(/\bOR\b/g)||[])).toHaveLength(16);
    expect(query).toContain('"South Sudan"');
    expect(query).toContain('"DR Congo"');
    expect(query).toContain('"roadblock"');
  });

  test('sends the bounded query to GDELT and normalizes returned regional articles',async()=>{
    fetchMock.mockResolvedValue({
      ok:true,
      status:200,
      json:async()=>({articles:[{
        url:'https://nation.africa/kenya/news/security/road-incident',
        title:'Kenya police report an attack on a major road',
        seendate:'20261011043000',
        domain:'nation.africa',
        language:'English',
        sourcecountry:'Kenya',
        tone:'-1.5',
      }]})
    });

    const items=await fetchGdelt();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requested=new URL(fetchMock.mock.calls[0][0]);
    expect(requested.hostname).toBe('api.gdeltproject.org');
    expect(requested.searchParams.get('query')).toBe(buildGdeltQuery());
    expect(requested.searchParams.get('timespan')).toBe('1h');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title:'Kenya police report an attack on a major road',
      url:'https://nation.africa/kenya/news/security/road-incident',
      country_code:'KE',
      credibility:72,
    });
    expect(items[0].external_id).toMatch(/^gdelt:/);
    expect(items[0].published_at).toBe('2026-10-11T04:30:00.000Z');
  });
});
