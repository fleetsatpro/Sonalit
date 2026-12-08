/**
 * S2-F1 Geofence Engine
 * Evaluates a GPS fix against org geofences and convoy route corridors.
 * All DB writes go through withOrg() per RULE C.
 */
const { distanceToSegment, haversine } = require('./haversine');
const { withOrg } = require('./orgScopedDb');
const { publish } = require('../realtime/centrifugo');
const logger = require('./logger');

// ── In-memory geofence cache (60s per org) ───────────────────────────────────
const _fenceCache = new Map(); // orgId → { ts, fences }

async function loadGeofences(orgId) {
  const cached = _fenceCache.get(orgId);
  if (cached && Date.now() - cached.ts < 60_000) return cached.fences;

  const fences = await withOrg(orgId, async (db) => {
    const r = await db.query(
      `SELECT id, name, type, coordinates, radius, active,
              corridor_width_km, active_from_time, active_to_time,
              days_of_week, checkpoint_order, dwell_alert_min
         FROM geofences
        WHERE active = true`,
    );
    return r.rows;
  });

  _fenceCache.set(orgId, { ts: Date.now(), fences });
  return fences;
}

// ── isGeofenceActiveNow ───────────────────────────────────────────────────────
function isGeofenceActiveNow(fence) {
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0=Sun

  if (fence.days_of_week && fence.days_of_week.length > 0) {
    if (!fence.days_of_week.includes(dayOfWeek)) return false;
  }

  if (fence.active_from_time && fence.active_to_time) {
    const hhmm = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
    if (hhmm < fence.active_from_time || hhmm > fence.active_to_time) return false;
  }

  return true;
}

// ── isPointInPolygon (ray casting, GeoJSON coordinates or custom path) ────────
function extractRing(coordinates) {
  if (!coordinates) return null;
  let c = coordinates;
  if (typeof c === 'string') {
    try { c = JSON.parse(c); } catch (_) { return null; }
  }
  // GeoJSON Polygon: { type: 'Polygon', coordinates: [[[lng, lat], ...]] }
  if (c?.type === 'Polygon' && Array.isArray(c.coordinates?.[0])) {
    return c.coordinates[0].map(([lng, lat]) => ({ lat, lng }));
  }
  // AI-created corridor fences store a route centreline and a separately
  // buffered envelope. The envelope is the containment boundary; using the
  // centreline as a closed ring would miss two-point routes and produce false
  // containment for multi-point routes.
  if ((c?.type === 'corridor' || Array.isArray(c?.buffer_polygon)) &&
      Array.isArray(c?.buffer_polygon) && c.buffer_polygon.length >= 4) {
    return c.buffer_polygon.map(([lat, lng]) => ({ lat: Number(lat), lng: Number(lng) }));
  }
  // Custom array format: [[lat, lng], ...]
  if (Array.isArray(c?.path)) return c.path.map(([lat, lng]) => ({ lat, lng }));
  if (Array.isArray(c) && Array.isArray(c[0])) return c.map(([lat, lng]) => ({ lat, lng }));
  return null;
}

function isPointInPolygon(lat, lng, coordinates) {
  const ring = extractRing(coordinates);
  if (!ring || ring.length < 3) return false;

  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].lng, yi = ring[i].lat;
    const xj = ring[j].lng, yj = ring[j].lat;
    const cross = (lng - xi) * (yj - yi) - (lat - yi) * (xj - xi);
    const dot = (lng - xi) * (xj - xi) + (lat - yi) * (yj - yi);
    const lengthSq = (xj - xi) ** 2 + (yj - yi) ** 2;
    if (lengthSq > 1e-18 && Math.abs(cross) <= 1e-9 && dot >= -1e-9 && dot <= lengthSq + 1e-9) return true;
    if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

// ── isPointInCorridor ─────────────────────────────────────────────────────────
function isPointInGeofence(lat, lng, fence) {
  if (!fence || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return false;
  let coordinates = fence.coordinates;
  if (typeof coordinates === 'string') {
    try { coordinates = JSON.parse(coordinates); } catch (_) { return false; }
  }
  const type = String(fence.type || '').toLowerCase();
  // A corridor can be stored as a routed centreline plus an explicit metre
  // threshold. This is authoritative for the PostGIS-free model; never ray-cast
  // an open LineString as if it were a closed polygon ring.
  if (type === 'corridor' && Array.isArray(coordinates?.path) &&
      (!Array.isArray(coordinates?.buffer_polygon) || coordinates.buffer_polygon.length < 4)) {
    const bufferM = Number(coordinates.buffer_m ??
      (fence.corridor_width_km == null ? NaN : Number(fence.corridor_width_km) * 1000));
    if (!Number.isFinite(bufferM) || bufferM < 10 || bufferM > 5000 ||
        coordinates.path.length < 2) return false;
    let minimumDistanceKm = Infinity;
    for (let i = 0; i < coordinates.path.length - 1; i++) {
      const a = coordinates.path[i], b = coordinates.path[i + 1];
      if (!Array.isArray(a) || !Array.isArray(b) || a.length < 2 || b.length < 2) return false;
      const [aLat, aLng, bLat, bLng] = [Number(a[0]), Number(a[1]), Number(b[0]), Number(b[1])];
      if (![aLat, aLng, bLat, bLng].every(Number.isFinite) ||
          Math.abs(aLat) > 85 || Math.abs(bLat) > 85 ||
          Math.abs(aLng) > 180 || Math.abs(bLng) > 180 ||
          haversine(aLat, aLng, bLat, bLng) > 500) return false;
      minimumDistanceKm = Math.min(minimumDistanceKm,
        distanceToSegment(Number(lat), Number(lng), aLat, aLng, bLat, bLng));
    }
    return Number.isFinite(minimumDistanceKm) && minimumDistanceKm * 1000 <= bufferM;
  }

  // Prefer explicit stored geometry for polygons and legacy buffered corridors.
  const ring = extractRing(coordinates);
  if (ring && ring.length >= 3) return isPointInPolygon(Number(lat), Number(lng), coordinates);

  if (type !== 'circle') return false;
  const centerLat = Number(coordinates?.lat ?? coordinates?.center?.lat ?? coordinates?.latitude ??
    (coordinates?.type === 'Point' ? coordinates.coordinates?.[1] : NaN));
  const centerLng = Number(coordinates?.lng ?? coordinates?.center?.lng ?? coordinates?.longitude ??
    (coordinates?.type === 'Point' ? coordinates.coordinates?.[0] : NaN));
  const radiusM = Number(fence.radius ?? fence.radius_m ?? coordinates?.radius_m ?? coordinates?.radius);
  if (!Number.isFinite(centerLat) || !Number.isFinite(centerLng) ||
      Math.abs(centerLat) > 90 || Math.abs(centerLng) > 180 ||
      !Number.isFinite(radiusM) || radiusM <= 0) return false;
  // geofences.radius is persisted in metres by both the main UI and Copilot.
  return haversine(Number(lat), Number(lng), centerLat, centerLng) * 1000 <= radiusM;
}

// ── isPointInCorridor ─────────────────────────────────────────────────────────
function isPointInCorridor(lat, lng, routeLine, widthKm) {
  if (!routeLine || routeLine.length < 2) return { inside: false, deviationKm: Infinity };

  let minDist = Infinity;
  for (let i = 0; i < routeLine.length - 1; i++) {
    const a = routeLine[i], b = routeLine[i + 1];
    const d = distanceToSegment(lat, lng, a.lat, a.lng, b.lat, b.lng);
    if (d < minDist) minDist = d;
  }

  return { inside: minDist <= widthKm, deviationKm: minDist };
}

// ── insertGeofenceEvent ───────────────────────────────────────────────────────
async function insertGeofenceEvent(orgId, eventData) {
  await withOrg(orgId, async (db) => {
    await db.query(
      `INSERT INTO geofence_events
         (org_id, geofence_id, vehicle_id, device_id, convoy_id,
          event_type, location, dwell_minutes, deviation_km)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        orgId, eventData.geofence_id ?? null, eventData.vehicle_id ?? null,
        eventData.device_id ?? null, eventData.convoy_id ?? null,
        eventData.event_type,
        JSON.stringify({ lat: eventData.lat, lng: eventData.lng }),
        eventData.dwell_minutes ?? null,
        eventData.deviation_km ?? null,
      ],
    );
  });
}

// ── loadConvoyCorridor ────────────────────────────────────────────────────────
async function loadConvoyCorridor(orgId, convoyId) {
  if (!convoyId) return null;
  try {
    const result = await withOrg(orgId, async (db) => db.query(
      `SELECT route_line, width_km FROM convoy_route_corridors
        WHERE convoy_id = $1 AND active = true`,
      [convoyId],
    ));
    if (!result.rows.length) return null;
    const row = result.rows[0];
    const routeLine = typeof row.route_line === 'string'
      ? JSON.parse(row.route_line) : row.route_line;
    return { routeLine, widthKm: parseFloat(row.width_km) };
  } catch (_) { return null; }
}

// ── enqueueAlert ─────────────────────────────────────────────────────────────
async function enqueueAlert(type, severity, message, vehicleId, convoyId) {
  try {
    const { getQueues } = require('../config/queue');
    const { alertQueue } = getQueues();
    if (alertQueue) {
      await alertQueue.add('geofence-alert', { vehicle_id: vehicleId, convoy_id: convoyId, type, severity, message });
    }
  } catch (_) {}
}

async function evaluateFenceTransitions(orgId, vehicleId, deviceId, fences, fix) {
  return withOrg(orgId, async (db) => {
    const transitions = [];
    const alerts = [];

    for (const fence of fences) {
      if (!isGeofenceActiveNow(fence)) continue;
      const inside = isPointInGeofence(fix.lat, fix.lng, fence);
      const lockKey = [
        'geofence-state',
        orgId,
        vehicleId || 'none',
        deviceId || 'none',
        fence.id,
      ].join(':');

      // The event ledger is the durable state store. The transaction lock
      // serializes concurrent fixes for the same vehicle/fence identity.
      await db.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [lockKey],
      );
      const previous = await db.query(
        `SELECT event_type, created_at
           FROM public.geofence_events
          WHERE org_id = $1
            AND geofence_id = $2
            AND vehicle_id IS NOT DISTINCT FROM $3
            AND device_id IS NOT DISTINCT FROM $4
            AND event_type IN ('enter', 'checkpoint_signin', 'exit')
          ORDER BY created_at DESC, id DESC
          LIMIT 1`,
        [orgId, fence.id, vehicleId || null, deviceId || null],
      );
      const lastTransition = previous.rows[0] || null;
      const wasInside = Boolean(lastTransition
        && (lastTransition.event_type === 'enter' || lastTransition.event_type === 'checkpoint_signin'));

      if (inside && !wasInside) {
        const eventType = fence.checkpoint_order != null ? 'checkpoint_signin' : 'enter';
        await db.query(
          `INSERT INTO public.geofence_events
             (org_id, geofence_id, vehicle_id, device_id, convoy_id,
              event_type, location, dwell_minutes, deviation_km)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            orgId, fence.id, vehicleId || null, deviceId || null, fix.convoyId || null,
            eventType, JSON.stringify({ lat: fix.lat, lng: fix.lng }), null, null,
          ],
        );
        transitions.push({ event_type: eventType, geofence_id: fence.id, vehicle_id: vehicleId || null });
      } else if (!inside && wasInside) {
        const exit = await db.query(
          `INSERT INTO public.geofence_events
             (org_id, geofence_id, vehicle_id, device_id, convoy_id,
              event_type, location, dwell_minutes, deviation_km)
           VALUES ($1,$2,$3,$4,$5,'exit',$6,$7,$8)
           RETURNING created_at`,
          [
            orgId, fence.id, vehicleId || null, deviceId || null, fix.convoyId || null,
            JSON.stringify({ lat: fix.lat, lng: fix.lng }), null, null,
          ],
        );
        transitions.push({ event_type: 'exit', geofence_id: fence.id, vehicle_id: vehicleId || null });

        const dwellThreshold = Number(fence.dwell_alert_min);
        const enteredAt = Date.parse(lastTransition.created_at);
        const exitedAt = Date.parse(exit.rows[0]?.created_at || new Date().toISOString());
        const dwellMinutes = Number.isFinite(enteredAt) && Number.isFinite(exitedAt)
          ? Math.max(0, (exitedAt - enteredAt) / 60_000)
          : 0;

        if (Number.isFinite(dwellThreshold) && dwellThreshold > 0 && dwellMinutes >= dwellThreshold) {
          const roundedDwell = Number(dwellMinutes.toFixed(1));
          await db.query(
            `INSERT INTO public.geofence_events
               (org_id, geofence_id, vehicle_id, device_id, convoy_id,
                event_type, location, dwell_minutes, deviation_km)
             VALUES ($1,$2,$3,$4,$5,'dwell_exceeded',$6,$7,$8)`,
            [
              orgId, fence.id, vehicleId || null, deviceId || null, fix.convoyId || null,
              JSON.stringify({ lat: fix.lat, lng: fix.lng }), roundedDwell, null,
            ],
          );
          alerts.push({
            type: 'dwell_exceeded',
            severity: 'warning',
            message: `Vehicle ${vehicleId} dwelled ${dwellMinutes.toFixed(0)} min in "${fence.name}"`,
          });
          transitions.push({ event_type: 'dwell_exceeded', geofence_id: fence.id, vehicle_id: vehicleId || null });
        }
      }
    }

    return { transitions, alerts };
  });
}

// ── Main evaluation function ──────────────────────────────────────────────────
async function evaluateVehiclePosition(orgId, vehicleId, deviceId, convoyId, fix) {
  const { lat, lng } = fix;

  // 1. Load active geofences and evaluate durable, tenant-scoped transitions.
  let fences = [];
  try { fences = await loadGeofences(orgId); } catch (error) {
    logger.warn(`geofenceEngine could not load geofences: ${error.message}`);
  }

  if (fences.length) {
    try {
      const { transitions, alerts } = await evaluateFenceTransitions(
        orgId, vehicleId, deviceId, fences, { lat, lng, convoyId },
      );
      for (const transition of transitions) {
        try {
          await publish(`org#${orgId}`, {
            type: 'geofence:event',
            event_type: transition.event_type,
            geofence_id: transition.geofence_id,
            vehicle_id: transition.vehicle_id,
          });
        } catch (error) {
          logger.warn(`geofenceEngine event publish failed: ${error.message}`);
        }
      }
      for (const alert of alerts) {
        await enqueueAlert(alert.type, alert.severity, alert.message, vehicleId, convoyId);
      }
    } catch (error) {
      logger.warn(`geofenceEngine state transition failed: ${error.message}`);
    }
  }

  // 2. Corridor check
  if (convoyId) {
    try {
      const corridor = await loadConvoyCorridor(orgId, convoyId);
      if (corridor) {
        const { inside, deviationKm } = isPointInCorridor(lat, lng, corridor.routeLine, corridor.widthKm);
        if (!inside) {
          const deviationRatio = deviationKm / corridor.widthKm;
          const severity = deviationRatio >= 4 ? 'critical' : 'high';

          try {
            await insertGeofenceEvent(orgId, {
              vehicle_id: vehicleId, device_id: deviceId, convoy_id: convoyId,
              event_type: 'route_deviation', lat, lng,
              deviation_km: parseFloat(deviationKm.toFixed(3)),
            });
            publish(`org#${orgId}`, {
              type: 'geofence:event', event_type: 'route_deviation',
              convoy_id: convoyId, vehicle_id: vehicleId,
              deviation_km: deviationKm,
            });
            await enqueueAlert('route_deviation', severity,
              `Vehicle ${vehicleId} is ${deviationKm.toFixed(1)} km off convoy corridor`,
              vehicleId, convoyId);
          } catch (e) { logger.warn(`geofenceEngine corridor event failed: ${e.message}`); }
        }
      }
    } catch (e) { logger.warn(`geofenceEngine corridor check failed: ${e.message}`); }
  }
}

// ── Invalidate cache when geofences change ────────────────────────────────────
function invalidateGeofenceCache(orgId) {
  if (orgId) _fenceCache.delete(orgId);
  else _fenceCache.clear();
}

module.exports = {
  isPointInPolygon,
  isPointInGeofence,
  isPointInCorridor,
  isGeofenceActiveNow,
  evaluateVehiclePosition,
  invalidateGeofenceCache,
};
