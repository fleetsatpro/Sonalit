'use strict';

/**
 * Forward geocoding for the corridor planner: turn a typed place name
 * ("Nairobi CBD", "Mombasa Rd depot") into candidate coordinates, so an
 * operator can plan a 4D corridor without hand-entering lat/lng.
 *
 * Provider order: Mapbox first, TomTom predictive search second, and
 * Nominatim only for non-typeahead geocoding. Mapbox and TomTom credentials
 * remain server-side; autocomplete callers disable public Nominatim because it
 * is not suitable for keystroke-driven requests.
 *
 * Nominatim's usage policy requires an identifying User-Agent and tolerates
 * only light traffic; it is a fallback for occasional corridor planning, not a
 * bulk geocoder. Best-effort throughout: a bad query or an unreachable API
 * returns an empty result rather than throwing. The network call is injectable
 * for tests.
 */

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const UA = 'Sonalit-Guardian';

function clampLimit(v) {
  return Math.min(10, Math.max(1, v || 5));
}

async function fromMapbox(q, limit, opts, fetchImpl) {
  const params = new URLSearchParams({ limit: String(limit), access_token: opts.mapboxToken, autocomplete: 'true' });
  if (opts.proximity && Number.isFinite(opts.proximity.lat) && Number.isFinite(opts.proximity.lng)) {
    params.set('proximity', `${opts.proximity.lng},${opts.proximity.lat}`); // bias toward here
  }
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?${params}`;

  const resp = await fetchImpl(url, { headers: { 'User-Agent': UA }, ...(opts.signal ? { signal: opts.signal } : {}) });
  if (!resp.ok) throw new Error('Mapbox geocoding failed with HTTP '+resp.status+'.');
  const json = await resp.json();
  const feats = Array.isArray(json.features) ? json.features : [];
  return feats
    .filter(f => Array.isArray(f.center) && f.center.length === 2 && f.center.every(value => value != null && value !== '' && Number.isFinite(Number(value))))
    .map(f => ({ name: f.place_name || f.text || q, lat: Number(f.center[1]), lng: Number(f.center[0]) }));
}

async function fromTomTom(q, limit, opts, fetchImpl) {
  const params = new URLSearchParams({
    key: opts.tomtomApiKey,
    typeahead: 'true',
    limit: String(Math.min(10, limit)),
    language: opts.language || 'en-US',
  });
  if (opts.proximity && Number.isFinite(opts.proximity.lat) && Number.isFinite(opts.proximity.lng)) {
    params.set('lat', String(opts.proximity.lat));
    params.set('lon', String(opts.proximity.lng));
  }

  const url = `https://api.tomtom.com/search/2/search/${encodeURIComponent(q)}.json?${params}`;
  const resp = await fetchImpl(url, { headers: { 'User-Agent': UA }, ...(opts.signal ? { signal: opts.signal } : {}) });
  if (!resp.ok) throw new Error('TomTom search failed with HTTP '+resp.status+'.');
  const json = await resp.json();
  const rows = Array.isArray(json.results) ? json.results : [];
  return rows
    .filter(item => item && item.position &&
      item.position.lat != null && item.position.lat !== '' &&
      item.position.lon != null && item.position.lon !== '' &&
      Number.isFinite(Number(item.position.lat)) && Number.isFinite(Number(item.position.lon)))
    .map(item => {
      const poiName = typeof item.poi?.name === 'string' ? item.poi.name.trim() : '';
      const address = typeof item.address?.freeformAddress === 'string' ? item.address.freeformAddress.trim() : '';
      const fallback = typeof item.address?.municipality === 'string' ? item.address.municipality.trim() : '';
      const name = [poiName, address].filter(Boolean).join(', ') || address || fallback || q;
      return { name, lat: Number(item.position.lat), lng: Number(item.position.lon) };
    });
}

async function fromNominatim(q, limit, opts, fetchImpl) {
  const params = new URLSearchParams({ q, format: 'jsonv2', limit: String(limit) });
  if (opts.proximity && Number.isFinite(opts.proximity.lat) && Number.isFinite(opts.proximity.lng)) {
    // Nominatim has no proximity parameter; a viewbox around the point is the
    // closest equivalent. It is left non-exclusive on purpose, so a good match
    // just outside the box is ranked lower rather than dropped.
    const { lat, lng } = opts.proximity;
    params.set('viewbox', `${lng - 3},${lat + 3},${lng + 3},${lat - 3}`);
  }

  const resp = await fetchImpl(`${NOMINATIM_URL}?${params}`, { headers: { 'User-Agent': UA }, ...(opts.signal ? { signal: opts.signal } : {}) });
  if (!resp.ok) throw new Error('Nominatim geocoding failed with HTTP '+resp.status+'.');
  const json = await resp.json();
  if (!Array.isArray(json)) return [];
  return json.filter(r => r && r.lat != null && r.lon != null && String(r.lat).trim() !== '' && String(r.lon).trim() !== '').map(r => ({
    name: r.display_name || r.name || q,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}

/**
 * Resolve a place name to candidate coordinates.
 * @param {string} query
 * @param {{mapboxToken?:string, tomtomApiKey?:string, limit?:number, proximity?:{lat:number,lng:number}, timeoutMs?:number, language?:string, fetchImpl?:Function}} opts
 * @returns {Promise<{results:Array<{name:string,lat:number,lng:number}>, provider:string|null, status:'AVAILABLE'|'NO_MATCHES'|'NOT_CONFIGURED'|'UNAVAILABLE'|'EMPTY_QUERY'}>}
 */
async function geocode(query, opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const q = (query || '').trim();
  if (!q) return { results: [], provider: null, status: 'EMPTY_QUERY' };
  if (!fetchImpl) return { results: [], provider: null, status: 'UNAVAILABLE' };

  const limit = clampLimit(opts.limit);
  const providers = [];
  if (opts.mapboxToken) providers.push({ name: 'mapbox', run: fromMapbox });
  if (opts.tomtomApiKey) providers.push({ name: 'tomtom', run: fromTomTom });
  // Public Nominatim does not support autocomplete. Callers serving type-ahead
  // queries must explicitly disable the one-off geocoding fallback.
  if (opts.allowNominatimFallback !== false) providers.push({ name: 'nominatim', run: fromNominatim });
  if (!providers.length) return { results: [], provider: null, status: 'NOT_CONFIGURED' };

  let providerResponded = false;
  for (const prov of providers) {
    // Give each provider its own timeout so a slow Mapbox attempt cannot
    // leave the Nominatim fallback with an already-aborted signal.
    let signal = opts.signal;
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      const timeoutMs = Number.isInteger(opts.timeoutMs) ? Math.max(250, Math.min(20000, opts.timeoutMs)) : 9000;
      const timeoutSignal = AbortSignal.timeout(timeoutMs);
      signal = signal && typeof AbortSignal.any === 'function'
        ? AbortSignal.any([signal, timeoutSignal])
        : signal || timeoutSignal;
    }
    const requestOptions = signal ? { ...opts, signal } : opts;
    try {
      const found = await prov.run(q, limit, requestOptions, fetchImpl);
      const results = found.filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lng));
      providerResponded = true;
      if (results.length) return { results, provider: prov.name, status: 'AVAILABLE' };
    } catch { /* try the next provider */ }
  }
  return { results: [], provider: null, status: providerResponded ? 'NO_MATCHES' : 'UNAVAILABLE' };
}

module.exports = { geocode };
