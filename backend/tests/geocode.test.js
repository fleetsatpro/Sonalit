'use strict';

const { geocode } = require('../src/services/geo/geocode');

const feature = (name, lng, lat) => ({ place_name: name, center: [lng, lat] });
const osmHit = (name, lng, lat) => ({ display_name: name, lat: String(lat), lon: String(lng) });

// Every case injects fetchImpl: geocode now has a keyless fallback provider, so
// a test that omits it would reach the real Nominatim over the network.
describe('geocode', () => {
  test('maps Mapbox features to {name,lat,lng}', async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => ({ features: [feature('Nairobi CBD, Kenya', 36.8219, -1.2921)] }),
    });
    const { results, provider } = await geocode('Nairobi CBD', { mapboxToken: 'tok', fetchImpl });
    expect(provider).toBe('mapbox');
    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({ name: 'Nairobi CBD, Kenya', lat: -1.2921, lng: 36.8219 });
  });

  test('URL-encodes the query, carries the token, and honours proximity bias', async () => {
    // An empty Mapbox answer now falls through to the fallback, so assert on
    // the Mapbox call specifically rather than on whichever ran last.
    const calls = [];
    const fetchImpl = async (url) => { calls.push(url); return { ok: true, json: async () => ({ features: [] }) }; };
    await geocode('Mombasa Rd depot', { mapboxToken: 'tok', fetchImpl, proximity: { lat: -1.3, lng: 36.8 } });
    const mapbox = calls.find(u => u.includes('api.mapbox.com'));
    expect(mapbox).toContain('/geocoding/v5/mapbox.places/Mombasa%20Rd%20depot.json');
    expect(mapbox).toContain('access_token=tok');
    expect(mapbox).toContain('autocomplete=true');
    expect(mapbox).toContain('proximity=36.8%2C-1.3');
  });

  test('uses the Photon OSM provider for SJM place searches and maps its GeoJSON shape', async () => {
    let seenUrl = '';
    const fetchImpl = async (url) => {
      seenUrl = url;
      return {
        ok: true,
        json: async () => ({
          features: [{
            geometry: { type: 'Point', coordinates: [36.8219, -1.2921] },
            properties: { name: 'Nairobi CBD', city: 'Nairobi', country: 'Kenya' },
          }],
        }),
      };
    };
    const result = await geocode('Nairobi CBD', {
      provider: 'photon',
      photonUrl: 'https://photon.example.test/api/',
      mapboxToken: 'must-not-be-used',
      allowNominatimFallback: false,
      disableCache: true,
      fetchImpl,
    });
    const url = new URL(seenUrl);
    expect(url.origin).toBe('https://photon.example.test');
    expect(url.pathname).toBe('/api/');
    expect(url.searchParams.get('q')).toBe('Nairobi CBD');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(result).toEqual({
      results: [{ name: 'Nairobi CBD, Nairobi, Kenya', lat: -1.2921, lng: 36.8219 }],
      provider: 'photon',
      status: 'AVAILABLE',
    });
  });

  test('uses Photon proximity bias and rejects malformed result coordinates', async () => {
    let seenUrl = '';
    const fetchImpl = async (url) => {
      seenUrl = url;
      return {
        ok: true,
        json: async () => ({
          features: [
            { geometry: { coordinates: [null, -1.3] }, properties: { name: 'Invalid' } },
            { geometry: { coordinates: [36.8, 'bad'] }, properties: { name: 'Invalid' } },
            { geometry: { coordinates: [36.8, -1.3] }, properties: { name: 'Valid depot' } },
          ],
        }),
      };
    };
    const result = await geocode('Nairobi depot', {
      provider: 'photon',
      proximity: { lat: -1.2, lng: 36.9 },
      disableCache: true,
      fetchImpl,
    });
    const url = new URL(seenUrl);
    expect(url.searchParams.get('lat')).toBe('-1.2');
    expect(url.searchParams.get('lon')).toBe('36.9');
    expect(result.results).toEqual([{ name: 'Valid depot', lat: -1.3, lng: 36.8 }]);
  });

  test('requires Photon endpoints to use credential-free HTTPS URLs', async () => {
    const fetchImpl = jest.fn();
    const result = await geocode('Nairobi', {
      provider: 'photon',
      photonUrl: 'http://127.0.0.1:2322/api/',
      fetchImpl,
    });
    expect(result).toEqual({ results: [], provider: null, status: 'UNAVAILABLE' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('blank query → empty without calling any API', async () => {
    let called = false;
    const fetchImpl = async () => { called = true; return { ok: true, json: async () => ({}) }; };
    const r = await geocode('   ', { mapboxToken: 'tok', fetchImpl });
    expect(r.results).toEqual([]);
    expect(called).toBe(false);
  });

  // ── Keyless fallback ───────────────────────────────────────────────────────
  // Without this, a deployment with no Mapbox token had no geocoding at all,
  // so the corridor planner could never resolve a place name.
  describe('without a Mapbox token', () => {
    test('falls back to Nominatim and maps its shape', async () => {
      let seen = '';
      const fetchImpl = async (url) => {
        seen = url;
        return { ok: true, json: async () => [osmHit('Kisumu, Kenya', 34.7541761, -0.1029109)] };
      };
      const { results, provider } = await geocode('Kisumu', { fetchImpl });
      expect(provider).toBe('nominatim');
      expect(seen).toContain('nominatim.openstreetmap.org/search');
      expect(seen).toContain('format=jsonv2');
      expect(results[0]).toEqual({ name: 'Kisumu, Kenya', lat: -0.1029109, lng: 34.7541761 });
    });

    test('translates proximity into a viewbox', async () => {
      let seen = '';
      const fetchImpl = async (url) => { seen = url; return { ok: true, json: async () => [] }; };
      await geocode('depot', { fetchImpl, proximity: { lat: -1.3, lng: 36.8 } });
      expect(seen).toContain('viewbox=');
      // lng-3, lat+3, lng+3, lat-3
      expect(decodeURIComponent(seen)).toContain('viewbox=33.8,1.7,39.8,-4.3');
    });

    test('a non-array Nominatim body is empty, not a crash', async () => {
      const fetchImpl = async () => ({ ok: true, json: async () => ({ error: 'rate limited' }) });
      await expect(geocode('x', { fetchImpl })).resolves.toEqual({ results: [], provider: null, status: 'NO_MATCHES' });
    });
  });

  test('falls through to Nominatim when Mapbox answers with nothing', async () => {
    const calls = [];
    const fetchImpl = async (url) => {
      calls.push(url);
      if (url.includes('mapbox')) return { ok: true, json: async () => ({ features: [] }) };
      return { ok: true, json: async () => [osmHit('Mombasa, Kenya', 39.6682, -4.0435)] };
    };
    const { results, provider } = await geocode('Mombasa', { mapboxToken: 'tok', fetchImpl });
    expect(calls).toHaveLength(2);
    expect(provider).toBe('nominatim');
    expect(results[0].lat).toBeCloseTo(-4.0435, 4);
  });

  test('a Mapbox outage falls through rather than failing the lookup', async () => {
    const fetchImpl = async (url) => {
      if (url.includes('mapbox')) throw new Error('network');
      return { ok: true, json: async () => [osmHit('Nairobi, Kenya', 36.8219, -1.2921)] };
    };
    const { provider } = await geocode('Nairobi', { mapboxToken: 'tok', fetchImpl });
    expect(provider).toBe('nominatim');
  });

  test('distinguishes an empty successful Mapbox response from a provider outage', async () => {
    const result = await geocode('JFK Terminal 4', {
      mapboxToken: 'tok',
      allowNominatimFallback: false,
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ features: [] }) }),
    });
    expect(result).toEqual({ results: [], provider: null, status: 'NO_MATCHES' });
  });

  test('reports a non-success Mapbox response as unavailable, not no matches', async () => {
    const result = await geocode('JFK Terminal 4', {
      mapboxToken: 'tok',
      allowNominatimFallback: false,
      fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({ features: [] }) }),
    });
    expect(result).toEqual({ results: [], provider: null, status: 'UNAVAILABLE' });
  });

  test('disables the public Nominatim fallback for autocomplete callers', async () => {
    const calls = [];
    const fetchImpl = async (url) => {
      calls.push(url);
      return { ok: true, json: async () => ({ features: [] }) };
    };
    const result = await geocode('JFK', {
      mapboxToken: 'tok',
      allowNominatimFallback: false,
      fetchImpl,
    });
    expect(result).toEqual({ results: [], provider: null, status: 'NO_MATCHES' });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('api.mapbox.com');
  });

  test('does not call public Nominatim when autocomplete has no configured provider', async () => {
    let called = false;
    const result = await geocode('JFK', {
      allowNominatimFallback: false,
      fetchImpl: async () => { called = true; throw new Error('unexpected network call'); },
    });
    expect(result).toEqual({ results: [], provider: null, status: 'NOT_CONFIGURED' });
    expect(called).toBe(false);
  });

  test('both providers failing → empty, not a throw', async () => {
    const fetchImpl = async () => { throw new Error('network'); };
    await expect(geocode('x', { mapboxToken: 'tok', fetchImpl }))
      .resolves.toEqual({ results: [], provider: null, status: 'UNAVAILABLE' });
  });

  test('rejects missing Mapbox coordinates instead of converting null to zero', async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => ({ features: [
        { place_name: 'Missing latitude', center: [36.8, null] },
        { place_name: 'Missing longitude', center: [null, -1.3] },
        feature('Valid place', 36.8, -1.3),
      ] }),
    });
    const { results, provider } = await geocode('place', { mapboxToken: 'tok', fetchImpl });
    expect(provider).toBe('mapbox');
    expect(results).toEqual([{ name: 'Valid place', lat: -1.3, lng: 36.8 }]);
  });

  test('rejects null and empty Nominatim coordinates instead of converting them to zero', async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => [
        { display_name: 'Missing latitude', lat: null, lon: '36.8' },
        { display_name: 'Missing longitude', lat: '-1.3', lon: '' },
        osmHit('Valid place', 36.8, -1.3),
      ],
    });
    const { results, provider } = await geocode('place', { fetchImpl });
    expect(provider).toBe('nominatim');
    expect(results).toEqual([{ name: 'Valid place', lat: -1.3, lng: 36.8 }]);
  });

  test('drops results with unusable coordinates', async () => {
    const fetchImpl = async () => ({
      ok: true, json: async () => [osmHit('Bad', 'abc', 'def'), osmHit('Good', 34.75, -0.1)],
    });
    const { results } = await geocode('x', { fetchImpl });
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Good');
  });
});
