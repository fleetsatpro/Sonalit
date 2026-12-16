'use strict';

/**
 * Forward geocoding for the corridor planner: turn a typed place name
 * ("Nairobi CBD", "Mombasa Rd depot") into candidate coordinates, so an
 * operator can plan a 4D corridor without hand-entering lat/lng.
 *
 * Mapbox remains available for non-persistent legacy lookups. SJM explicitly
 * selects Photon (OpenStreetMap) because its selected place coordinates are
 * persisted in journey records and must not come from a temporary Mapbox result.
 * Photon supports search-as-you-type; its public demo is intended for occasional
 * lookups only, so results are cached in-process and the endpoint is configurable
 * for a self-hosted deployment. Nominatim is retained only for non-autocomplete
 * callers because its public usage policy forbids autocomplete.
 *
 * All network calls are injectable for tests. Provider failures degrade to an
 * explicit unavailable/empty result rather than throwing into route intake.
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


const PHOTON_DEFAULT_URL = 'https://photon.komoot.io/api/';
const PHOTON_CACHE_TTL_MS = 5 * 60 * 1000;
const PHOTON_CACHE_MAX_ENTRIES = 500;
const photonCache = new Map();
const PHOTON_PUBLIC_MIN_INTERVAL_MS = 1000;
let photonPublicLastRequestAt = 0;
let photonPublicRequestTail = Promise.resolve();

async function fetchPhotonPublic(url, options, fetchImpl) {
  let release;
  const previous = photonPublicRequestTail;
  photonPublicRequestTail = new Promise(resolve => { release = resolve; });
  await previous;
  try {
    const waitMs = Math.max(0, PHOTON_PUBLIC_MIN_INTERVAL_MS - (Date.now() - photonPublicLastRequestAt));
    if (waitMs > 0) await new Promise(resolve => setTimeout(resolve, waitMs));
    if (options.signal && options.signal.aborted) throw new Error('Photon lookup was aborted before dispatch.');
    photonPublicLastRequestAt = Date.now();
    return await fetchImpl(url.toString(), options);
  } finally {
    release();
  }
}

function photonFeatureName(properties, query) {
  const parts = [
    properties.name,
    properties.housenumber && properties.street
      ? `${properties.housenumber} ${properties.street}`
      : properties.street,
    properties.city || properties.locality || properties.district || properties.county,
    properties.state,
    properties.postcode,
    properties.country,
  ].map(value => typeof value === 'string' ? value.trim() : '').filter(Boolean);
  return [...new Set(parts)].join(', ') || query;
}

async function fromPhoton(q, limit, opts, fetchImpl) {
  const baseUrl = String(opts.photonUrl || process.env.SJM_PHOTON_GEOCODER_URL || process.env.PHOTON_GEOCODER_URL || PHOTON_DEFAULT_URL);
  const url = new URL(baseUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) {
    throw new Error('Photon geocoder URL must be a credential-free HTTPS URL.');
  }

  const params = url.searchParams;
  params.set('q', q);
  params.set('limit', String(limit));
  if (opts.proximity && Number.isFinite(opts.proximity.lat) && Number.isFinite(opts.proximity.lng)) {
    params.set('lat', String(opts.proximity.lat));
    params.set('lon', String(opts.proximity.lng));
  }

  const cacheKey = `${url.origin}${url.pathname}?${params.toString()}`;
  const now = Date.now();
  const cached = opts.disableCache ? null : photonCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    photonCache.delete(cacheKey);
    photonCache.set(cacheKey, cached);
    return cached.results.map(item => ({ ...item }));
  }
  if (cached) photonCache.delete(cacheKey);

  const requestOptions = {
    headers: { 'User-Agent': 'Sonalit-SJM/2.1 (https://sonalit.com; location suggestions)' },
    ...(opts.signal ? { signal: opts.signal } : {}),
  };
  // The shared public demo explicitly asks projects to keep usage occasional.
  // Serialize this instance to no more than one upstream request per second.
  // A configured self-hosted endpoint is not subject to the demo's throttle.
  const resp = url.hostname === 'photon.komoot.io'
    ? await fetchPhotonPublic(url, requestOptions, fetchImpl)
    : await fetchImpl(url.toString(), requestOptions);
  if (!resp.ok) throw new Error('Photon geocoding failed with HTTP ' + resp.status + '.');
  const json = await resp.json();
  const features = Array.isArray(json.features) ? json.features : [];
  const results = features.map(feature => {
    const coordinates = feature && feature.geometry && feature.geometry.coordinates;
    const properties = feature && feature.properties && typeof feature.properties === 'object'
      ? feature.properties : {};
    if (!Array.isArray(coordinates) || coordinates.length < 2 ||
        coordinates[0] == null || coordinates[1] == null ||
        !Number.isFinite(Number(coordinates[0])) || !Number.isFinite(Number(coordinates[1]))) return null;
    return {
      name: photonFeatureName(properties, q),
      lat: Number(coordinates[1]),
      lng: Number(coordinates[0]),
    };
  }).filter(Boolean);

  if (!opts.disableCache) {
    photonCache.set(cacheKey, { results, expiresAt: now + PHOTON_CACHE_TTL_MS });
    while (photonCache.size > PHOTON_CACHE_MAX_ENTRIES) {
      photonCache.delete(photonCache.keys().next().value);
    }
  }
  return results;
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
 * @param {{provider?:'photon'|'mapbox'|'nominatim', photonUrl?:string, mapboxToken?:string, limit?:number, proximity?:{lat:number,lng:number}, timeoutMs?:number, fetchImpl?:Function, disableCache?:boolean}} opts
 * @returns {Promise<{results:Array<{name:string,lat:number,lng:number}>, provider:string|null, status:'AVAILABLE'|'NO_MATCHES'|'NOT_CONFIGURED'|'UNAVAILABLE'|'EMPTY_QUERY'}>}
 */
async function geocode(query, opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const q = (query || '').trim();
  if (!q) return { results: [], provider: null, status: 'EMPTY_QUERY' };
  if (!fetchImpl) return { results: [], provider: null, status: 'UNAVAILABLE' };

  const limit = clampLimit(opts.limit);
  const providers = [];
  if (opts.provider === 'photon') {
    providers.push({ name: 'photon', run: fromPhoton });
  } else if (opts.provider === 'nominatim') {
    providers.push({ name: 'nominatim', run: fromNominatim });
  } else {
    if (opts.mapboxToken) providers.push({ name: 'mapbox', run: fromMapbox });
    // Public Nominatim does not support autocomplete. Callers serving type-ahead
    // queries must explicitly disable the one-off geocoding fallback.
    if (opts.allowNominatimFallback !== false) providers.push({ name: 'nominatim', run: fromNominatim });
  }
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
