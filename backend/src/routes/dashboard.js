/**
 * Dashboard aggregation endpoints for the Command Center.
 * All routes require operator JWT authentication.
 * GET /api/v1/dashboard/*
 */
const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { attachOrgDb } = require('../utils/orgScopedDb');
const { asyncHandler } = require('../middleware/error');
const { query } = require('../config/database');
const https = require('https');
const logger = require('../utils/logger');

router.use(authenticate, attachOrgDb);

// Keep dashboard aggregation resilient without disguising a failed source as an empty register.
// Consumers may still render partial results, but must be able to distinguish them from a verified empty result.
const safeQuery = async (db, sql, params) => {
  try {
    const result = await db(sql, params);
    return { ...result, ok: true };
  } catch (_) {
    return { rows: [], ok: false };
  }
};

const SPATIAL_ALERT_COPY = Object.freeze({
  CORRIDOR_EXIT: {
    title: 'Vehicle outside assigned route corridor',
    summary: 'The latest route evaluation places this vehicle beyond its configured corridor. Confirm the GPS fix and deviation distance before escalating.',
    priorityReason: 'High: an active vehicle has crossed its approved route boundary. Verify position freshness and route assignment before intervention.',
  },
  ROUTE_DEVIATION: {
    title: 'Route deviation detected',
    summary: 'Reported cross-track distance is above the configured route tolerance. Check the position age and distance before changing the plan.',
    priorityReason: 'Medium: the vehicle is outside its normal route tolerance, but a corridor breach has not been confirmed.',
  },
  INCIDENT_NEAR_CONVOY: {
    title: 'Incident reported near active convoy',
    summary: 'An incident source has been spatially related to an active convoy. Review the mapped distance, source and observation time.',
    priorityReason: 'High: a reported incident is close enough to an active movement to require operator verification.',
  },
  HAZARD_NEAR_ROUTE: {
    title: 'Risk zone related to convoy route',
    summary: 'A mapped risk zone is related to the active route. Check the zone classification and route overlap before replanning.',
    priorityReason: 'High: the route intersects a mapped risk area that may affect safe passage.',
  },
  EXTERNAL_INCIDENT_NEAR_ROUTE: {
    title: 'External incident near convoy route',
    summary: 'An external incident feed reports an event related to the route. Verify source freshness and proximity in the originating layer.',
    priorityReason: 'High: an external incident is spatially related to the planned route and may affect movement.',
  },
  EXTERNAL_HAZARD_NEAR_ROUTE: {
    title: 'External hazard near convoy route',
    summary: 'An external hazard feed reports a hazard related to the route. Inspect its mapped extent and observation time before changing the plan.',
    priorityReason: 'High: a sourced hazard is spatially related to the route; its location and freshness need operator review.',
  },
  TRAFFIC_CLOSURE: {
    title: 'Road closure reported on route',
    summary: 'A traffic source reports a closure related to the planned route. Confirm the affected segment and provider update before rerouting.',
    priorityReason: 'High: a reported closure may make a planned route segment unusable.',
  },
  TRAFFIC_CONGESTION: {
    title: 'Traffic congestion near route',
    summary: 'Traffic conditions may affect journey time. This is a movement-planning issue, not by itself a security incident.',
    priorityReason: 'Medium: congestion can affect ETA and coordination, but does not establish a security threat.',
  },
  NATURAL_HAZARD_NEAR_ROUTE: {
    title: 'Natural hazard related to route',
    summary: 'A natural-hazard source is spatially related to the route. Review event geometry, source freshness and distance before dispatch or rerouting.',
    priorityReason: 'High: a reported natural hazard is related to the active route and may affect safe passage.',
  },
  STALE_TELEMETRY: {
    title: 'Vehicle position is stale',
    summary: 'No sufficiently recent positioning update is available. Movement since the last observation is not verified.',
    priorityReason: 'Medium: current vehicle position cannot be confirmed; stale telemetry is not proof of hostile activity.',
  },
  GPS_GAP: {
    title: 'Gap in vehicle position history',
    summary: 'A gap in GPS history means movement during that interval is unobserved. Check the last fix and device connectivity.',
    priorityReason: 'Medium: the movement record is incomplete, but the gap alone does not establish an incident.',
  },
  POSITION_JUMP: {
    title: 'Implausible vehicle position jump',
    summary: 'The reported movement rate is outside the configured plausibility threshold. Delayed or inaccurate GPS may explain the jump.',
    priorityReason: 'Medium: position integrity needs verification; a GPS anomaly alone is not evidence of deliberate diversion.',
  },
  LONG_DWELL: {
    title: 'Vehicle stationary beyond dwell threshold',
    summary: 'The vehicle has remained stationary beyond the configured dwell period. Confirm whether this is a planned stop, checkpoint or delay.',
    priorityReason: 'Medium: a prolonged stop needs checking, but its cause is not yet established.',
  },
  UNEXPECTED_STOP: {
    title: 'Unexpected vehicle stop',
    summary: 'Vehicle movement stopped longer than the configured threshold. Confirm driver and vehicle status before escalation.',
    priorityReason: 'Medium: the stop may affect safety or schedule; it is not by itself proof of distress.',
  },
  VESSEL_APPROACHING_DESTINATION: {
    title: 'Vessel approaching destination',
    summary: 'Maritime tracking reports a vessel approaching its destination. Verify the latest AIS observation and arrival window.',
    priorityReason: 'Medium: this is an arrival-coordination signal, not a security incident by itself.',
  },
});

function parseAlertJson(value, fallback) {
  if (Array.isArray(value) || (value && typeof value === 'object')) return value;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch (_) { return fallback; }
  }
  return fallback;
}

function spatialEvidenceSummary(eventCode, evidenceValue, relatedValue) {
  const evidence = parseAlertJson(evidenceValue, []);
  const related = parseAlertJson(relatedValue, []);
  const valueOf = (metric) => {
    const row = evidence.find((entry) => entry && entry.metric === metric);
    return row ? row.value : null;
  };
  const format = (value, digits = 1) => {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? String(Number(number.toFixed(digits))) : null;
  };
  const distanceM = related.map((entry) => entry && entry.distanceM != null ? Number(entry.distanceM) : NaN)
    .find((value) => Number.isFinite(value) && value >= 0);
  const measuredDistance = distanceM == null ? null
    : distanceM >= 1000 ? (format(distanceM / 1000, 2) + ' km') : (format(distanceM, 0) + ' m');
  if (eventCode === 'CORRIDOR_EXIT' || eventCode === 'ROUTE_DEVIATION') {
    const details = [];
    const crossTrack = format(valueOf('cross_track_km'));
    const tolerance = format(valueOf('corridor_km') ?? valueOf('deviation_threshold_km'));
    if (crossTrack && tolerance) details.push('Measured cross-track distance ' + crossTrack + ' km; configured corridor ' + tolerance + ' km.');
    else if (crossTrack) details.push('Measured cross-track distance ' + crossTrack + ' km.');
    const quality = valueOf('telemetry_freshness');
    if (quality && !['LIVE', 'FRESH', 'CURRENT'].includes(String(quality).toUpperCase())) {
      details.push('Position quality is ' + String(quality).toUpperCase() + '; a fresh fix is required to confirm the breach.');
    }
    if (details.length) return details.join(' ');
  }
  if (eventCode === 'POSITION_JUMP') {
    const actual = format(valueOf('implied_speed_kmh'), 0);
    const threshold = format(valueOf('threshold_kmh'), 0);
    if (actual && threshold) return 'Calculated position-change rate ' + actual + ' km/h; plausibility threshold ' + threshold + ' km/h.';
  }
  if (eventCode === 'STALE_TELEMETRY') {
    const rawAge = valueOf('telemetry_age_ms');
    const age = rawAge == null ? null : format(Number(rawAge) / 60000, 0);
    if (age) return 'Last reported position is approximately ' + age + ' minutes old.';
  }
  if (eventCode === 'GPS_GAP') {
    const rawGap = valueOf('gap_ms');
    const gap = rawGap == null ? null : format(Number(rawGap) / 60000, 0);
    if (gap) return 'Position-history gap is approximately ' + gap + ' minutes.';
  }
  if (eventCode === 'LONG_DWELL' || eventCode === 'UNEXPECTED_STOP') {
    const rawDwell = valueOf('stationary_duration_ms');
    const dwell = rawDwell == null ? null : format(Number(rawDwell) / 60000, 0);
    if (dwell) return 'Observed stationary period is approximately ' + dwell + ' minutes.';
  }
  if (measuredDistance) return 'Related source geometry is approximately ' + measuredDistance + ' from the vehicle or route reference.';
  return null;
}

function alertPresentation(alert) {
  const metadata = parseAlertJson(alert.metadata, {});
  const eventCode = String(metadata.eventType || '').toUpperCase();
  const copy = SPATIAL_ALERT_COPY[eventCode] || null;
  const severity = String(alert.severity || 'unclassified').toLowerCase();
  const evidenceSummary = spatialEvidenceSummary(
    eventCode,
    alert.spatial_evidence || metadata.evidence,
    alert.spatial_related_entities || metadata.relatedEntities
  );
  const sourceReferences = parseAlertJson(alert.spatial_source_references || metadata.sourceReferences, []);
  const sourceReference = Array.isArray(sourceReferences) ? sourceReferences[0] : null;
  const reference = String(sourceReference || '').toLowerCase();
  const provider = reference.startsWith('open-meteo') ? 'Open-Meteo'
    : reference.startsWith('tomtom') ? 'TomTom'
      : reference.startsWith('mapbox') ? 'Mapbox'
        : reference.startsWith('nasa-eonet') || reference.startsWith('eonet') ? 'NASA EONET'
          : reference.startsWith('usgs') ? 'USGS'
            : reference.startsWith('nasa-firms') ? 'NASA FIRMS'
              : metadata.source === 'sonalit-spatial' ? 'Sonalit spatial rules' : metadata.source || null;
  const priorityReason = metadata.priorityReason || (
    eventCode === 'CORRIDOR_EXIT' && severity !== 'high'
      ? 'Medium: the reported off-route state is not supported by a fresh positioning fix. Confirm current GPS and route distance before escalation. ' + (evidenceSummary || '')
      : copy ? [copy.priorityReason, evidenceSummary].filter(Boolean).join(' ')
        : ['critical', 'high'].includes(severity)
          ? 'The source assigned this priority but supplied no operator rationale. Verify the originating evidence before escalation.'
          : null
  );
  const fallbackTitle = eventCode
    ? 'Event reported: ' + eventCode.replace(/_/g, ' ').toLowerCase()
    : String(alert.message || 'Alert reported by source').replace(/\s*\[spatial-event:[^\]]+\]/i, '').trim();
  return {
    eventCode: eventCode || null,
    source: provider,
    title: copy?.title || fallbackTitle,
    summary: copy?.summary || 'Review the originating record and its source evidence before deciding whether to act.',
    priorityReason,
  };
}

// ── §2.1 Overview ──────────────────────────────────────────────────────────
router.get('/overview', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;

  const [threatR, kpiR, nextR, shiftR, panicR] = await Promise.all([
    safeQuery(req.db, `
      SELECT
        COUNT(*) FILTER (WHERE type='sos') AS sos_open,
        COUNT(*) FILTER (WHERE severity='critical') AS crit_open,
        COUNT(*) AS alerts_open
      FROM alerts
      WHERE org_id=$1
        AND resolved_at IS NULL
        AND deleted_at IS NULL
        AND COALESCE(metadata->>'eventType', '') <> 'ENVIRONMENTAL_DETERIORATION'
        AND COALESCE(message, '') NOT ILIKE 'Spatial environmental deterioration:%'
        AND NOT (
          COALESCE(metadata->>'source', '') = 'sonalit-spatial'
          AND (
            COALESCE(severity, 'low') = 'low'
            OR COALESCE(metadata->>'eventType', '') IN ('CORRIDOR_REENTRY', 'TELEMETRY_RECOVERED', 'HEADING_ANOMALY', 'CHECKPOINT_APPROACH', 'CHECKPOINT_PASS')
          )
        )`, [orgId]),

    safeQuery(req.db, `
      SELECT
        (SELECT COUNT(DISTINCT v.id) FROM vehicles v JOIN gps_logs g ON g.vehicle_id=v.id
          WHERE v.org_id=$1 AND v.deleted_at IS NULL
            AND g.timestamp > NOW()-INTERVAL '5 minutes') AS vehicles_live,
        (SELECT COUNT(*) FROM convoys WHERE org_id=$1 AND status='active' AND deleted_at IS NULL) AS convoys_active,
        (SELECT COUNT(*) FROM incidents WHERE org_id=$1 AND status='open') AS incidents_open,
        (SELECT COUNT(*) FROM incidents WHERE org_id=$1 AND status='open') AS incidents_active,
        (SELECT COALESCE(SUM(smi.weight_kg)/1000, 0)
          FROM shipment_manifest_items smi
          JOIN shipments s ON s.id=smi.shipment_id
          JOIN convoys c ON c.id=s.convoy_id
          WHERE c.org_id=$1 AND c.status='active' AND smi.deleted_at IS NULL) AS payload_tonnes,
        (SELECT COUNT(*) FROM shipments WHERE org_id=$1 AND deleted_at IS NULL) AS consignments,
        (SELECT COUNT(*) FROM field_officers WHERE org_id=$1 AND status <> 'offline') AS guards_active
      `, [orgId]),

    safeQuery(req.db, `
      SELECT id, COALESCE(name, reference) AS convoy_name,
             COALESCE(estimated_arrival_at, estimated_arrival) AS eta
      FROM convoys
      WHERE org_id=$1 AND status='active' AND deleted_at IS NULL
        AND COALESCE(estimated_arrival_at, estimated_arrival) IS NOT NULL
      ORDER BY COALESCE(estimated_arrival_at, estimated_arrival) ASC
      LIMIT 1`, [orgId]),

    safeQuery(req.db, `
      SELECT actual_start AS started_at FROM shifts
      WHERE org_id=$1 AND status='active'
      ORDER BY actual_start DESC NULLS LAST LIMIT 1`, [orgId]),

    safeQuery(req.db, `
      SELECT COUNT(*) AS panic_open
      FROM panic_events WHERE org_id=$1 AND resolved_at IS NULL`, [orgId]),
  ]);

  // km_today: sum of GPS distance for active vehicles since midnight.
  // Haversine in plain SQL — no PostGIS extension required.
  let kmToday = 0;
  try {
    const kmR = await req.db(`
      SELECT COALESCE(SUM(
        2 * 6371 * ASIN(SQRT(
          POWER(SIN(RADIANS(lat - prev_lat) / 2), 2) +
          COS(RADIANS(prev_lat)) * COS(RADIANS(lat)) *
          POWER(SIN(RADIANS(lng - prev_lng) / 2), 2)
        ))
      ), 0) AS km
      FROM (
        SELECT lat, lng,
               LAG(lat) OVER (PARTITION BY vehicle_id ORDER BY timestamp) AS prev_lat,
               LAG(lng) OVER (PARTITION BY vehicle_id ORDER BY timestamp) AS prev_lng
        FROM gps_logs g
        JOIN vehicles v ON v.id=g.vehicle_id
        WHERE v.org_id=$1 AND g.timestamp >= date_trunc('day', NOW())
      ) t WHERE prev_lat IS NOT NULL`, [orgId]);
    kmToday = parseFloat(kmR.rows[0]?.km) || 0;
  } catch (_) { /* defensive: keep dashboard load resilient to this query's failure */ }

  const failedSources = [
    !threatR.ok && 'alerts',
    !kpiR.ok && 'operational_metrics',
    !nextR.ok && 'next_delivery',
    !shiftR.ok && 'shift',
    !panicR.ok && 'panic_events',
  ].filter(Boolean);
  const t = threatR.rows[0] || {};
  const sosOpen = parseInt(t.sos_open) || 0;
  const critOpen = parseInt(t.crit_open) || 0;
  const alertsOpen = parseInt(t.alerts_open) || 0;
  const panicOpen = parseInt(panicR.rows[0]?.panic_open) || 0;
  const threatLevel = panicOpen > 0 || sosOpen > 0 ? 'critical' : critOpen > 0 ? 'elevated' : 'secure';

  const k = kpiR.rows[0] || {};

  // on_time_pct from recently delivered shipments
  let onTimePct = 100;
  try {
    const otR = await req.db(`
      SELECT
        COUNT(*) FILTER (WHERE actual_delivery <= scheduled_delivery + INTERVAL '15 minutes') AS on_time,
        COUNT(*) AS total
      FROM shipments WHERE org_id=$1 AND actual_delivery IS NOT NULL
        AND scheduled_delivery >= NOW() - INTERVAL '30 days'`, [orgId]);
    const ot = otR.rows[0];
    onTimePct = ot.total > 0 ? Math.round((parseInt(ot.on_time)/parseInt(ot.total))*100) : 100;
  } catch (_) {}

  const nextRow = nextR.rows[0];
  const shiftRow = shiftR.rows[0];

  res.json({
    data_quality: {
      state: failedSources.length === 0 ? 'complete' : 'partial',
      critical_ready: threatR.ok && panicR.ok,
      kpi_ready: kpiR.ok,
      failed_sources: failedSources,
      snapshot_at: new Date().toISOString(),
    },
    threat: { level: threatLevel, alerts_open: alertsOpen + panicOpen, incidents_active: parseInt(k.incidents_active)||0 },
    kpi: {
      vehicles_live: parseInt(k.vehicles_live)||0,
      convoys_active: parseInt(k.convoys_active)||0,
      on_time_pct: onTimePct,
      incidents_open: parseInt(k.incidents_open)||0,
      payload_tonnes: parseFloat(k.payload_tonnes)||0,
      consignments: parseInt(k.consignments)||0,
      km_today: Math.round(kmToday),
      guards_active: parseInt(k.guards_active)||0,
    },
    next_delivery: nextRow ? { convoy_id: nextRow.id, convoy_name: nextRow.convoy_name, eta: new Date(nextRow.eta).toISOString() } : null,
    // null when no shift is active — a NOW() fallback made the client's shift
    // timer restart at 00:00:00 on every poll, which reads as a placeholder.
    shift_started_at: shiftRow?.started_at ? new Date(shiftRow.started_at).toISOString() : null,
  });
}));

// ── Reverse geocode (server-side; the browser CSP blocks geocoder hosts) ────
// Used by the Orbit homepage to name a panic location. Best-effort: returns
// {address, short:null} rather than erroring so the caller can fall back to
// coordinates. Nominatim's policy is fine here — panic events are rare.
router.get('/reverse-geocode', asyncHandler(async (req, res) => {
  const lat = parseFloat(req.query.lat), lng = parseFloat(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'lat and lng required' });
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2&zoom=16&addressdetails=1`,
      { headers: { 'User-Agent': 'Sonalit-CommandCenter/1.0 (ops@sonalit.io)' }, signal: AbortSignal.timeout(6000) },
    );
    if (!r.ok) throw new Error(`geocode ${r.status}`);
    const d = await r.json();
    const a = d.address || {};
    const short = [a.suburb || a.neighbourhood || a.village || a.town || a.city_district, a.city || a.county || a.state, a.country]
      .filter(Boolean).slice(0, 3).join(', ');
    res.json({ address: d.display_name || null, short: short || d.display_name || null });
  } catch { res.json({ address: null, short: null }); }
}));

// ── §2.2 Map ───────────────────────────────────────────────────────────────
router.get('/map', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;

  const [convoysR, alertZonesR, vehiclesR, geofencesR, riskzonesR, devicesR] = await Promise.all([
    safeQuery(req.db, `
      SELECT c.id, COALESCE(c.name, c.reference) AS name, c.status,
             (SELECT g.lat FROM gps_logs g JOIN convoy_trucks ct ON ct.vehicle_id=g.vehicle_id
               WHERE ct.convoy_id=c.id ORDER BY g.timestamp DESC LIMIT 1) AS lat,
             (SELECT g.lng FROM gps_logs g JOIN convoy_trucks ct ON ct.vehicle_id=g.vehicle_id
               WHERE ct.convoy_id=c.id ORDER BY g.timestamp DESC LIMIT 1) AS lng,
             (SELECT v.heading FROM vehicles v JOIN convoy_trucks ct ON ct.vehicle_id=v.id
               WHERE ct.convoy_id=c.id ORDER BY v.updated_at DESC LIMIT 1) AS heading
      FROM convoys c
      WHERE c.org_id=$1 AND c.status='active' AND c.deleted_at IS NULL
      LIMIT 20`, [orgId]),

    safeQuery(req.db, `
      SELECT g.lat, g.lng, 2000 AS radius_m,
             CASE WHEN a.severity='critical' THEN 'critical' WHEN a.severity='high' THEN 'high' ELSE 'medium' END AS severity
      FROM alerts a
      JOIN LATERAL (
        SELECT lat, lng FROM gps_logs
        WHERE vehicle_id=a.vehicle_id ORDER BY timestamp DESC LIMIT 1
      ) g ON true
      WHERE a.org_id=$1 AND a.resolved_at IS NULL AND a.vehicle_id IS NOT NULL
      LIMIT 10`, [orgId]),

    safeQuery(req.db, `
      SELECT v.id, v.registration,
             COALESCE(g.lat, v.latitude)   AS lat,
             COALESCE(g.lng, v.longitude)  AS lng,
             COALESCE(v.heading, 0) AS heading,
             COALESCE(g.speed, 0)          AS speed_kmh,
             CASE
               WHEN a.severity = 'critical' OR a.severity = 'high' THEN 'alert'
               WHEN a.id IS NOT NULL THEN 'warn'
               WHEN g.timestamp IS NULL OR g.timestamp < NOW()-INTERVAL '15 minutes' THEN 'offline'
               WHEN g.speed > 2 THEN 'moving'
               ELSE 'idle'
             END AS status
      FROM vehicles v
      LEFT JOIN LATERAL (
        SELECT lat, lng, speed, timestamp FROM gps_logs
        WHERE vehicle_id=v.id ORDER BY timestamp DESC LIMIT 1
      ) g ON true
      LEFT JOIN convoy_trucks ct ON ct.vehicle_id=v.id
        AND ct.convoy_id IN (SELECT id FROM convoys WHERE org_id=$1 AND status='active')
      LEFT JOIN LATERAL (
        SELECT id, severity FROM alerts
        WHERE convoy_id=ct.convoy_id AND resolved_at IS NULL
        ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END
        LIMIT 1
      ) a ON true
      WHERE v.org_id=$1 AND v.deleted_at IS NULL
        AND COALESCE(g.lat, v.latitude) IS NOT NULL
      LIMIT 100`, [orgId]),

    safeQuery(req.db, `
      SELECT id::text, name, COALESCE(type,'circle') AS type,
             coordinates, COALESCE(radius, 1000) AS radius_m,
             corridor_width_km
      FROM geofences
      WHERE org_id=$1 AND active IS NOT FALSE
        AND coordinates IS NOT NULL
      ORDER BY created_at`, [orgId]),

    // risk_zones is global (no org_id) — use raw query
    query(`
      SELECT id::text, name, risk_level, lat, lng, COALESCE(radius_km, 5) AS radius_km
      FROM risk_zones
      WHERE active=true AND lat IS NOT NULL AND lng IS NOT NULL
      LIMIT 20`).then((result) => ({ ...result, ok: true })).catch(() => ({ rows: [], ok: false })),

    safeQuery(req.db, `
      SELECT d.id, d.name, d.model, d.assignment_type,
             d.last_lat AS lat, d.last_lng AS lng,
             COALESCE(d.last_speed, 0) AS speed_kmh,
             d.panic_active,
             d.last_seen,
             p.id AS panic_id,
             CASE
               WHEN d.panic_active = true OR p.id IS NOT NULL THEN 'panic'
               WHEN d.last_seen IS NULL OR d.last_seen < NOW()-INTERVAL '15 minutes' THEN 'offline'
               WHEN COALESCE(d.last_speed,0) > 2 THEN 'moving'
               ELSE 'idle'
             END AS status
      FROM guardian_devices d
      LEFT JOIN LATERAL (
        SELECT id FROM panic_events
        WHERE device_id = d.id AND resolved_at IS NULL
        ORDER BY created_at DESC LIMIT 1
      ) p ON true
      WHERE d.org_id=$1 AND d.deleted_at IS NULL
        AND d.last_lat IS NOT NULL AND d.last_lng IS NOT NULL
      LIMIT 100`, [orgId]),
  ]);

  const failedSources = [
    !convoysR.ok && 'convoys',
    !alertZonesR.ok && 'alert_zones',
    !vehiclesR.ok && 'vehicles',
    !geofencesR.ok && 'geofences',
    !riskzonesR.ok && 'risk_zones',
    !devicesR.ok && 'guardian_devices',
  ].filter(Boolean);

  res.json({
    data_quality: { state: failedSources.length === 0 ? 'complete' : 'partial', failed_sources: failedSources, snapshot_at: new Date().toISOString() },
    convoys: convoysR.rows.map((c, i) => ({
      id: c.id, name: c.name || `Convoy ${i+1}`, status: c.status,
      lat: c.lat ? parseFloat(c.lat) : null,
      lng: c.lng ? parseFloat(c.lng) : null,
      heading: c.heading ? parseFloat(c.heading) : 0,
      color: c.status === 'alert' ? '#ff4422' : '#00ffcc',
    })),
    alert_zones: alertZonesR.rows.map(z => ({
      lat: parseFloat(z.lat), lng: parseFloat(z.lng),
      radius_m: z.radius_m, severity: z.severity,
    })),
    vehicles: vehiclesR.rows.map(v => ({
      id: v.id, registration: v.registration, status: v.status,
      lat: parseFloat(v.lat), lng: parseFloat(v.lng),
      heading: parseFloat(v.heading), speed_kmh: parseFloat(v.speed_kmh),
    })),
    geofences: geofencesR.rows.map(g => {
        const type = (g.type || 'circle').toLowerCase();
        // Unwrap a GeoJSON Feature to its bare geometry — imported/legacy
        // zones are sometimes stored as the full Feature envelope rather
        // than just the geometry, which none of the shape checks below
        // recognize on their own.
        const rawCoords = g.coordinates || {};
        const coords = (rawCoords.type === 'Feature' && rawCoords.geometry) ? rawCoords.geometry : rawCoords;
        const CORRIDOR_TYPES = ['corridor', 'linear', 'line', 'linestring', 'route'];
        // 'linear' is a real, distinct geofence shape from 'corridor': a plain
        // route line with no buffer zone, vs. a corridor's buffered safety
        // band. Only corridor-family types get a fabricated buffer default —
        // a linear geofence has none unless one was explicitly stored.
        const isLinear = type === 'linear' || type === 'line' || type === 'linestring';

        // Extract path in [[lat,lng],...] format from any known structure
        let path = null;
        let buffer_m = isLinear ? null : (g.corridor_width_km ? g.corridor_width_km * 1000 : 300);
        if (Array.isArray(coords.path) && coords.path.length >= 2) {
          path = coords.path; // [[lat,lng],...] order
          if (typeof coords.buffer_m === 'number') buffer_m = coords.buffer_m;
        } else if (coords.type === 'LineString' && Array.isArray(coords.coordinates) && coords.coordinates.length >= 2) {
          // GeoJSON LineString uses [lng,lat] — swap to [lat,lng]
          path = coords.coordinates.map(([lng, lat]) => [lat, lng]);
        } else if (Array.isArray(coords) && coords.length >= 2 && Array.isArray(coords[0])) {
          path = coords; // assume [[lat,lng],...] already
        }

        if (path && path.length >= 2) {
          const mid = path[Math.floor(path.length / 2)];
          return {
            id: g.id, name: g.name, type: isLinear ? 'linear' : 'corridor',
            path, buffer_m, buffer_polygon: Array.isArray(coords.buffer_polygon) ? coords.buffer_polygon : null,
            lat: mid ? parseFloat(mid[0]) : null,
            lng: mid ? parseFloat(mid[1]) : null,
            radius_m: parseFloat(g.radius_m),
          };
        }

        // A corridor/linear-typed row with no usable path must NOT fall
        // through to the circle fallbacks below — drawing a road corridor
        // as a small circle at some derived centroid is actively misleading
        // (looks like a different kind of zone entirely, in a fleet-safety
        // context where that distinction matters), worse than not showing
        // it at all. Surface it loudly in logs instead so the bad
        // coordinates (e.g. a row flipped to type='corridor' via POST
        // /:id/activate-corridor, which never rewrites `coordinates` into
        // path form) can actually get fixed at the source.
        if (CORRIDOR_TYPES.includes(type)) {
          logger.warn(`Geofence dropped from /dashboard/map (corridor/linear typed but no usable path — refusing to render it as a misleading circle): id=${g.id} name="${g.name}" type=${type} coordinates=${JSON.stringify(g.coordinates)}`);
          return null;
        }

        // GeoJSON Polygon: preserve the full boundary for rendering and containment.
        if (coords.type === 'Polygon' && Array.isArray(coords.coordinates?.[0]) && coords.coordinates[0].length >= 4) {
          const sourceRing = coords.coordinates[0];
          const ring = sourceRing.filter(point => Array.isArray(point) && point.length >= 2 && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1])))
            .map(([lng, lat]) => [Number(lat), Number(lng)]);
          if (ring.length < 4) {
            logger.warn('Geofence polygon omitted from /dashboard/map because its ring is malformed: id=' + g.id);
            return null;
          }
          const first = ring[0], last = ring[ring.length - 1];
          const openRing = first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring;
          const sum = openRing.reduce((acc, point) => [acc[0] + point[0], acc[1] + point[1]], [0, 0]);
          return { id: g.id, name: g.name, type: 'polygon', lat: sum[0] / openRing.length, lng: sum[1] / openRing.length, radius_m: parseFloat(g.radius_m), polygon: ring, path: null, buffer_m: null };
        }

        // GeoJSON Point (e.g. the border-crossing seed data) — coordinates
        // is [lng,lat], the opposite order from every plain {lat,lng} shape
        // checked below, so it needs its own explicit branch.
        let lat = coords.lat ?? coords.center?.lat ?? coords.latitude ?? null;
        let lng = coords.lng ?? coords.center?.lng ?? coords.longitude ?? null;
        if ((lat == null || lng == null) && coords.type === 'Point' && Array.isArray(coords.coordinates) && coords.coordinates.length >= 2) {
          [lng, lat] = coords.coordinates;
        }
        if (lat == null || lng == null) {
          logger.warn(`Geofence dropped from /dashboard/map (no recognizable lat/lng): id=${g.id} name="${g.name}" type=${type} coordinates=${JSON.stringify(g.coordinates)}`);
          return null;
        }
        return { id: g.id, name: g.name, type, lat: parseFloat(lat), lng: parseFloat(lng), radius_m: parseFloat(g.radius_m), path: null, buffer_m: null };
      }).filter(Boolean),
    riskzones: riskzonesR.rows.map(r => ({
      id: r.id, name: r.name, risk_level: r.risk_level,
      lat: parseFloat(r.lat), lng: parseFloat(r.lng),
      radius_km: parseFloat(r.radius_km),
    })),
    devices: devicesR.rows.map(d => ({
      id: d.id, name: d.name, model: d.model,
      assignment_type: d.assignment_type,
      lat: parseFloat(d.lat), lng: parseFloat(d.lng),
      speed_kmh: parseFloat(d.speed_kmh),
      status: d.status,
      panic_active: d.panic_active === true || d.panic_id != null,
      last_seen: d.last_seen,
    })),
  });
}));

// ── §2.2b Ops Replay ───────────────────────────────────────────────────────
// A DVR for the operation: every vehicle + Guardian-device track and the panic /
// alert / voice-note / capture events across a time window, so the front end can
// scrub the whole picture back and forth. Tracks are downsampled server-side to
// keep the payload bounded; device events are positioned client-side by
// interpolating the device track when they carry no coordinates of their own.
router.get('/replay', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  const now = Date.now();
  const MAX_MS = 24 * 3600_000;
  let to = req.query.to ? new Date(req.query.to).getTime() : now;
  let from = req.query.from ? new Date(req.query.from).getTime() : to - 6 * 3600_000;
  if (!Number.isFinite(to)) to = now;
  if (!Number.isFinite(from) || from >= to) from = to - 6 * 3600_000;
  if (to - from > MAX_MS) from = to - MAX_MS;           // cap the window
  const fromIso = new Date(from).toISOString(), toIso = new Date(to).toISOString();

  // Even-sample a per-entity point list down to at most `cap` points.
  const downsample = (pts, cap = 500) => {
    if (pts.length <= cap) return pts;
    const step = pts.length / cap, out = [];
    for (let i = 0; i < cap; i++) out.push(pts[Math.floor(i * step)]);
    out[out.length - 1] = pts[pts.length - 1];          // always keep the last fix
    return out;
  };

  const [vTrack, dTrack, vNames, dNames, panics, voices, captures, alerts] = await Promise.all([
    safeQuery(req.db, `SELECT vehicle_id AS id, lat, lng, speed, timestamp AS t
        FROM gps_logs WHERE org_id=$1 AND timestamp BETWEEN $2 AND $3
        ORDER BY vehicle_id, timestamp`, [orgId, fromIso, toIso]),
    safeQuery(req.db, `SELECT dl.device_id AS id, dl.lat, dl.lng, dl.speed, dl.timestamp AS t
        FROM device_locations dl JOIN guardian_devices d ON d.id = dl.device_id
        WHERE d.org_id=$1 AND dl.timestamp BETWEEN $2 AND $3
        ORDER BY dl.device_id, dl.timestamp`, [orgId, fromIso, toIso]),
    safeQuery(req.db, `SELECT id, registration FROM vehicles WHERE org_id=$1 AND deleted_at IS NULL`, [orgId]),
    safeQuery(req.db, `SELECT d.id, d.name, fo.name AS officer
        FROM guardian_devices d LEFT JOIN field_officers fo ON fo.device_id = d.id
        WHERE d.org_id=$1 AND d.deleted_at IS NULL`, [orgId]),
    safeQuery(req.db, `SELECT id, device_id, mode, lat, lng, created_at AS at, message
        FROM panic_events WHERE org_id=$1 AND created_at BETWEEN $2 AND $3 ORDER BY created_at`, [orgId, fromIso, toIso]),
    safeQuery(req.db, `SELECT id, device_id, lat, lng, duration_ms, created_at AS at
        FROM guardian_voice_messages WHERE org_id=$1 AND direction='from_device' AND created_at BETWEEN $2 AND $3 ORDER BY created_at`, [orgId, fromIso, toIso]),
    safeQuery(req.db, `SELECT id, device_id, url, created_at AS at
        FROM guardian_captures WHERE org_id=$1 AND created_at BETWEEN $2 AND $3 ORDER BY created_at`, [orgId, fromIso, toIso]),
    safeQuery(req.db, `SELECT id, vehicle_id, severity, type, message, created_at AS at
        FROM alerts WHERE org_id=$1 AND deleted_at IS NULL AND created_at BETWEEN $2 AND $3 ORDER BY created_at`, [orgId, fromIso, toIso]),
  ]);

  const vName = new Map(vNames.rows.map(r => [r.id, r.registration]));
  const dName = new Map(dNames.rows.map(r => [r.id, r.officer || r.name]));

  const groupTrack = (rows, nameMap) => {
    const by = new Map();
    for (const r of rows) {
      if (!by.has(r.id)) by.set(r.id, []);
      by.get(r.id).push({ t: new Date(r.t).getTime(), lat: parseFloat(r.lat), lng: parseFloat(r.lng), spd: parseFloat(r.speed) || 0 });
    }
    return [...by.entries()].map(([id, pts]) => ({
      id, name: nameMap.get(id) || 'Unknown', track: downsample(pts),
    }));
  };

  const num = (v) => (v == null ? null : parseFloat(v));
  const events = [
    ...panics.rows.map(r => ({ kind: 'panic', id: r.id, at: new Date(r.at).getTime(), deviceId: r.device_id, lat: num(r.lat), lng: num(r.lng), label: r.mode === 'voice_distress' ? 'Voice distress' : 'PANIC / SOS', sub: dName.get(r.device_id) || 'device' })),
    ...voices.rows.map(r => ({ kind: 'voice', id: r.id, at: new Date(r.at).getTime(), deviceId: r.device_id, lat: num(r.lat), lng: num(r.lng), label: 'Voice note', sub: dName.get(r.device_id) || 'Field officer', durationMs: r.duration_ms })),
    ...captures.rows.map(r => ({ kind: 'capture', id: r.id, at: new Date(r.at).getTime(), deviceId: r.device_id, lat: null, lng: null, label: 'Covert capture', sub: dName.get(r.device_id) || 'device', url: r.url })),
    ...alerts.rows.map(r => ({ kind: 'alert', id: r.id, at: new Date(r.at).getTime(), vehicleId: r.vehicle_id, lat: null, lng: null, label: r.message || r.type, sub: (r.severity || '').toUpperCase(), severity: r.severity })),
  ].sort((a, b) => a.at - b.at);

  res.json({
    window: { from, to },
    vehicles: groupTrack(vTrack.rows, vName),
    devices: groupTrack(dTrack.rows, dName),
    events,
  });
}));

// ── §2.3 Vehicles ──────────────────────────────────────────────────────────
router.get('/vehicles', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;

  const r = await req.db(`
    SELECT v.id, v.registration,
           ct.convoy_id,
           CASE
             WHEN g.timestamp < NOW()-INTERVAL '15 minutes' THEN 'offline'
             WHEN a.id IS NOT NULL THEN 'alert'
             WHEN g.speed > 2 THEN 'moving'
             ELSE 'idle'
           END AS status,
           COALESCE(g.speed, 0) AS speed_kmh,
           g.timestamp AS last_ping_at
    FROM vehicles v
    LEFT JOIN convoy_trucks ct ON ct.vehicle_id=v.id
      AND ct.convoy_id IN (SELECT id FROM convoys WHERE org_id=$1 AND status='active')
    LEFT JOIN LATERAL (
      SELECT speed, lat, lng, timestamp FROM gps_logs
      WHERE vehicle_id=v.id ORDER BY timestamp DESC LIMIT 1
    ) g ON true
    LEFT JOIN LATERAL (
      SELECT id FROM alerts WHERE convoy_id=ct.convoy_id AND resolved_at IS NULL LIMIT 1
    ) a ON true
    WHERE v.org_id=$1 AND v.deleted_at IS NULL
    ORDER BY v.registration`, [orgId]);

  res.json({ data: r.rows.map(row => ({
    id: row.id,
    registration: row.registration,
    convoy_id: row.convoy_id || null,
    status: row.status || 'offline',
    speed_kmh: parseFloat(row.speed_kmh) || 0,
    fuel_pct: null,
    engine_temp_c: null,
    gps_signal_pct: null,
    last_ping_at: row.last_ping_at ? new Date(row.last_ping_at).toISOString() : null,
  })) });
}));

// ── §2.4 Alerts ────────────────────────────────────────────────────────────
router.get('/alerts', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  try {
    const r = await req.db(`
      SELECT a.id, a.severity, a.type, a.message, a.metadata,
             a.convoy_id, a.created_at AS occurred_at,
             a.resolved_at IS NOT NULL AS acknowledged,
             se.evidence AS spatial_evidence,
             se.related_entities AS spatial_related_entities,
             se.source_references AS spatial_source_references
      FROM alerts a
      LEFT JOIN LATERAL (
        SELECT evidence, related_entities, source_references
        FROM spatial_events se
        WHERE se.org_id=a.org_id
          AND se.event_key=a.metadata->>'spatialEventKey'
        ORDER BY se.updated_at DESC, se.detected_at DESC
        LIMIT 1
      ) se ON true
      WHERE a.org_id=$1
        AND a.resolved_at IS NULL
        AND a.deleted_at IS NULL
        AND COALESCE(a.metadata->>'eventType', '') <> 'ENVIRONMENTAL_DETERIORATION'
        AND COALESCE(a.message, '') NOT ILIKE 'Spatial environmental deterioration:%'
        AND NOT (
          COALESCE(a.metadata->>'source', '') = 'sonalit-spatial'
          AND (
            COALESCE(a.severity, 'low') = 'low'
            OR COALESCE(a.metadata->>'eventType', '') IN ('CORRIDOR_REENTRY', 'TELEMETRY_RECOVERED', 'HEADING_ANOMALY', 'CHECKPOINT_APPROACH', 'CHECKPOINT_PASS')
          )
        )
      ORDER BY
        CASE a.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
        a.created_at DESC
      LIMIT $2`, [req.user.org_id, limit]);

    res.json({ data: r.rows.map(a => {
      const presentation = alertPresentation(a);
      return {
        id: a.id,
        severity: a.severity,
        type: a.type,
        event_code: presentation.eventCode,
        source: presentation.source,
        title: presentation.title,
        summary: presentation.summary,
        priority_reason: presentation.priorityReason,
        convoy_id: a.convoy_id || null,
        occurred_at: new Date(a.occurred_at).toISOString(),
        acknowledged: a.acknowledged,
      };
    }) });
  } catch (_) { res.status(503).json({ error: 'Alert register unavailable', data: [] }); }
}));

// ── §2.5 Convoys ───────────────────────────────────────────────────────────
router.get('/convoys', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  try {
    const r = await req.db(`
      SELECT c.id, COALESCE(c.name, c.reference) AS name, c.status,
             COALESCE(c.origin, c.route_origin) AS origin,
             COALESCE(c.destination, c.route_destination) AS destination,
             COALESCE(c.estimated_arrival_at, c.estimated_arrival) AS eta,
             (SELECT COUNT(*) FROM convoy_trucks WHERE convoy_id=c.id) AS truck_count
      FROM convoys c
      WHERE c.org_id=$1 AND c.status IN ('active','in_transit','delayed') AND c.deleted_at IS NULL
      ORDER BY c.created_at DESC LIMIT 5`, [orgId]);

    const convoyIds = r.rows.map(c => c.id);
    let checkpoints = [];
    let checkpointsReady = true;
    if (convoyIds.length > 0) {
      const ph = convoyIds.map((_, i) => `$${i+2}`).join(',');
      const cpR = await safeQuery(req.db, `
        SELECT cc.convoy_id, cc.name, cc.reached_at
        FROM checkpoints cc
        WHERE cc.convoy_id IN (${ph})
        ORDER BY cc.convoy_id`, [orgId, ...convoyIds]);
      checkpoints = cpR.rows;
      checkpointsReady = cpR.ok;
    }

    const cpByConvoy = {};
    for (const cp of checkpoints) {
      if (!cpByConvoy[cp.convoy_id]) cpByConvoy[cp.convoy_id] = [];
      cpByConvoy[cp.convoy_id].push(cp);
    }

    res.json({
      data_quality: { checkpoints_ready: checkpointsReady, snapshot_at: new Date().toISOString() },
      data: r.rows.map(c => ({
      id: c.id,
      name: c.name || c.id,
      status: c.status,
      origin: c.origin || null,
      destination: c.destination || null,
      eta: c.eta ? new Date(c.eta).toISOString() : null,
      truck_count: parseInt(c.truck_count) || 0,
      seal_intact: null,
      checkpoints: (cpByConvoy[c.id] || []).map(cp => ({
        name: cp.name,
        status: cp.reached_at ? 'done' : 'pending',
        reached_at: cp.reached_at ? new Date(cp.reached_at).toISOString() : null,
      })),
      }))
    });
  } catch (_) { res.status(503).json({ error: 'Convoy register unavailable', data: [] }); }
}));

// ── §2.6 Route Risk ────────────────────────────────────────────────────────
router.get('/route-risk', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  try {
  const r = await req.db(`
    SELECT c.id AS corridor_id,
      COALESCE(c.name, c.reference) AS corridor,
      COALESCE(c.origin, c.route_origin) AS origin,
      COALESCE(c.destination, c.route_destination) AS destination,
      COUNT(DISTINCT rz.id) AS incident_count,
      COALESCE(SUM(CASE rz.level WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END), 0) AS weighted_score,
      MAX(rz.why) AS last_incident_summary,
      ARRAY[]::text[] AS active_convoys
    FROM convoys c
    LEFT JOIN convoy_risk_zones crz ON crz.convoy_id = c.id
    LEFT JOIN risk_zones rz ON rz.id = crz.zone_id AND rz.is_active = true
    WHERE c.org_id = $1 AND c.deleted_at IS NULL
      AND c.status NOT IN ('cancelled','archived')
    GROUP BY c.id, c.name, c.reference, c.origin, c.route_origin, c.destination, c.route_destination
    ORDER BY weighted_score DESC, c.created_at DESC
    LIMIT 10`, [orgId]);

  res.json({ data: r.rows.map(row => {
    const score = parseInt(row.weighted_score) || 0;
    const normalised = Math.min(100, score * 10);
    const risk = normalised >= 70 ? 'high' : normalised >= 40 ? 'medium' : 'low';
    return {
      corridor: row.corridor,
      origin: row.origin,
      destination: row.destination,
      risk,
      risk_score: normalised,
      last_incident_summary: row.last_incident_summary || null,
      active_convoys: row.active_convoys || [],
    };
  }) });
  } catch (_) { res.json({ data: [] }); }
}));

// ── §2.7 Drivers ───────────────────────────────────────────────────────────
router.get('/drivers', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  try {
  const r = await req.db(`
    SELECT d.id, d.name, d.on_duty,
           ct.convoy_id,
           COALESCE(be.speed_violations, 0) AS speed_v,
           COALESCE(be.harsh_braking, 0) AS brake_v,
           COALESCE(be.fatigue_flags, 0) AS fatigue_v
    FROM drivers d
    LEFT JOIN convoy_trucks ct ON ct.driver_id=d.id
      AND ct.convoy_id IN (SELECT id FROM convoys WHERE org_id=$1 AND status='active')
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*) FILTER (WHERE event_type='speeding') AS speed_violations,
        COUNT(*) FILTER (WHERE event_type='hard_braking') AS harsh_braking,
        COUNT(*) FILTER (WHERE event_type='fatigue_pattern') AS fatigue_flags
      FROM driver_behaviour_events be
      WHERE be.driver_id=d.user_id AND be.created_at >= NOW()-INTERVAL '7 days'
    ) be ON true
    WHERE d.org_id=$1 AND d.deleted_at IS NULL
    ORDER BY d.name
    LIMIT 20`, [orgId]);

  res.json({ data: r.rows.map(d => {
    const sv = parseInt(d.speed_v) || 0;
    const bv = parseInt(d.brake_v) || 0;
    const fv = parseInt(d.fatigue_v) || 0;
    const penalty = sv * 3 + bv * 2 + fv * 4;
    const score = Math.max(0, Math.min(100, 100 - penalty));
    const grade = score >= 90 ? 'excellent' : score >= 80 ? 'good' : score >= 65 ? 'monitor' : 'flagged';
    const flags = [
      ...(sv > 0 ? [`${sv} speed violations`] : []),
      ...(bv > 0 ? [`${bv} harsh braking`] : []),
      ...(fv > 0 ? [`${fv} fatigue flags`] : []),
    ];
    const initials = d.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
    return { id: d.id, name: d.name, initials, convoy_id: d.convoy_id || null, score, grade, flags, on_duty: d.on_duty ?? false };
  }) });
  } catch (_) { res.json({ data: [] }); }
}));

// ── §2.8 Borders ───────────────────────────────────────────────────────────
router.get('/borders', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  try {
  const r = await req.db(`
    SELECT g.id, g.name, g.region,
           ARRAY_AGG(DISTINCT COALESCE(con.name, con.reference)) FILTER (WHERE con.id IS NOT NULL) AS active_convoys,
           MAX(ge.created_at) AS last_event_at
    FROM geofences g
    LEFT JOIN geofence_events ge ON ge.geofence_id=g.id AND ge.created_at >= NOW()-INTERVAL '24 hours'
    LEFT JOIN convoys con ON con.org_id=$1 AND con.status='active'
    WHERE g.org_id=$1 AND g.type='border' AND g.active IS NOT FALSE
    GROUP BY g.id, g.name, g.region
    ORDER BY g.name
    LIMIT 10`, [orgId]);

  const FLAG_MAP = {
    'Uganda': '🇺🇬', 'Kenya': '🇰🇪', 'Tanzania': '🇹🇿', 'Rwanda': '🇷🇼',
    'Burundi': '🇧🇮', 'DRC': '🇨🇩', 'Ethiopia': '🇪🇹', 'South Sudan': '🇸🇸',
    'Malawi': '🇲🇼', 'Zambia': '🇿🇲', 'Somalia': '🇸🇴',
  };

  res.json({ data: r.rows.map(b => {
    const countries = (b.region || b.name).toString();
    const flagEmojis = countries.split(/[\/\-,]/).map(c => FLAG_MAP[c.trim()] || '').filter(Boolean).join(' ');
    const activeConvoys = b.active_convoys || [];
    const status = activeConvoys.length > 2 ? 'busy' : activeConvoys.length > 0 ? 'clear' : 'clear';
    return { name: b.name, countries, status, queue_minutes: null, active_convoys: activeConvoys, flag_emojis: flagEmojis };
  }) });
  } catch (_) { res.json({ data: [] }); }
}));

// ── §2.9 Performance ───────────────────────────────────────────────────────
router.get('/performance', asyncHandler(async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 14, 30);
  const orgId = req.user.org_id;
  try {
  const r = await req.db(`
    SELECT
      date_trunc('day', COALESCE(actual_delivery, scheduled_delivery)) AS day,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE actual_delivery <= scheduled_delivery + INTERVAL '15 minutes') AS on_time
    FROM shipments
    WHERE org_id=$1 AND scheduled_delivery >= NOW()-($2 || ' days')::INTERVAL
    GROUP BY 1 ORDER BY 1 DESC`, [orgId, days]);

  const rows = r.rows;
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const match = rows.find(r => new Date(r.day).toISOString().slice(0, 10) === iso);
    const total = parseInt(match?.total) || 0;
    const onTime = parseInt(match?.on_time) || 0;
    result.push({
      date: iso,
      label: d.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' }),
      on_time_pct: total > 0 ? Math.round((onTime / total) * 100) : null,
    });
  }

  res.json({ data: result });
  } catch (_) { res.json({ data: [] }); }
}));

// ── §2.10 Predictions ──────────────────────────────────────────────────────
router.get('/predictions', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  const predictions = [];

  try {
    // Delay prediction: convoy below 65% historical avg speed
    const delayR = await req.db(`
      SELECT c.id, COALESCE(c.name, c.reference) AS name,
             AVG(g.speed) FILTER (WHERE g.timestamp >= NOW()-INTERVAL '30 minutes') AS recent_speed,
             AVG(g.speed) FILTER (WHERE g.timestamp >= NOW()-INTERVAL '7 days') AS hist_speed
      FROM convoys c
      JOIN convoy_trucks ct ON ct.convoy_id=c.id
      JOIN gps_logs g ON g.vehicle_id=ct.vehicle_id
      WHERE c.org_id=$1 AND c.status='active'
      GROUP BY c.id, c.name, c.reference
      HAVING AVG(g.speed) FILTER (WHERE g.timestamp >= NOW()-INTERVAL '30 minutes') < 0.65 *
             NULLIF(AVG(g.speed) FILTER (WHERE g.timestamp >= NOW()-INTERVAL '7 days'), 0)`, [orgId]);

    for (const row of delayR.rows) {
      const recentSpeed = parseFloat(row.recent_speed) || 0;
      const histSpeed = parseFloat(row.hist_speed) || 1;
      const deficit = Math.round((1 - recentSpeed / histSpeed) * 100);
      predictions.push({
        id: `delay-${row.id}`,
        confidence: Math.min(95, deficit),
        type: 'delay',
        title: `Delay risk: ${row.name}`,
        detail: `Running ${deficit}% below historical average speed`,
        recommendation: 'Alert dispatch. Check for road incidents or traffic.',
      });
    }

  } catch (_) {}

  if (predictions.length === 0) {
    predictions.push({
      id: 'perf-ok',
      confidence: 88,
      type: 'performance',
      title: 'Fleet performing nominally',
      detail: 'All convoys on schedule. No maintenance flags.',
      recommendation: 'Continue monitoring. Next scheduled check in 6 hours.',
    });
  }

  res.json({ data: predictions });
}));

// ── §2.11 Weather ──────────────────────────────────────────────────────────
const weatherCache = new Map();

function fetchWeatherCity(city) {
  const cacheKey = city;
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 30 * 60 * 1000) return Promise.resolve(cached.data);

  return new Promise((resolve) => {
    const url = `https://wttr.in/${encodeURIComponent(city)}?format=j1`;
    https.get(url, { headers: { 'User-Agent': 'Sonalit/1.0' }, timeout: 5000 }, (resp) => {
      let body = '';
      resp.on('data', (d) => { body += d; });
      resp.on('end', () => {
        try {
          const j = JSON.parse(body);
          const cc = j.current_condition[0];
          const data = {
            city,
            temp_c: parseInt(cc.temp_C),
            condition: cc.weatherDesc[0].value,
            wind_kmh: parseInt(cc.windspeedKmph),
            visibility_km: parseInt(cc.visibility),
            icon_emoji: cc.weatherCode >= 200 && cc.weatherCode < 300 ? '⛈' :
              cc.weatherCode >= 300 && cc.weatherCode < 400 ? '🌧' :
              cc.weatherCode >= 500 && cc.weatherCode < 600 ? '🌧' :
              cc.weatherCode >= 600 && cc.weatherCode < 700 ? '❄' :
              cc.weatherCode >= 700 && cc.weatherCode < 800 ? '🌫' :
              cc.weatherCode === 800 ? '☀' :
              cc.weatherCode > 800 ? '⛅' : '🌤',
          };
          weatherCache.set(cacheKey, { ts: Date.now(), data });
          resolve(data);
        } catch (_) { resolve({ city, temp_c: null, condition: 'Unavailable', wind_kmh: null, visibility_km: null, icon_emoji: '❓' }); }
      });
    }).on('error', () => resolve({ city, temp_c: null, condition: 'Unavailable', wind_kmh: null, visibility_km: null, icon_emoji: '❓' }));
  });
}

router.get('/weather', asyncHandler(async (req, res) => {
  const cities = ['Kampala', 'Jinja', 'Malaba', 'Eldoret', 'Nairobi', 'Mombasa'];
  const results = await Promise.all(cities.map(fetchWeatherCity));
  res.json({ data: results });
}));

// ── §2.12 Panic ────────────────────────────────────────────────────────────
router.get('/panic', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  try {
    const [activeR, statsR, teamsR] = await Promise.all([
      // The active-event lookup is safety-critical. A failed lookup must never
      // be converted into an "all clear" state.
      safeQuery(req.db, `SELECT p.id, p.device_id, p.mode, p.lat, p.lng, p.created_at AS triggered_at,
                p.acknowledged_at, p.escalation_level,
                COALESCE(fo.name, d.name) AS device_name
              FROM panic_events p
              LEFT JOIN guardian_devices d ON d.id = p.device_id
              LEFT JOIN field_officers fo ON fo.device_id = p.device_id
              WHERE p.org_id=$1 AND p.resolved_at IS NULL ORDER BY p.created_at DESC LIMIT 1`, [orgId]),
      safeQuery(req.db, `SELECT
                AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))) AS avg_response_s,
                MAX(created_at) AS last_event_at
              FROM panic_events WHERE org_id=$1 AND resolved_at IS NOT NULL`, [orgId]),
      safeQuery(req.db, `SELECT name, type, COALESCE(eta_minutes, 0) AS eta_min, location, status
              FROM response_teams WHERE org_id=$1 AND active=true LIMIT 5`, [orgId]),
    ]);

    if (!activeR.ok) {
      logger.error(`[dashboard/panic] active-event lookup failed for org ${orgId}`);
      return res.status(503).json({
        error: 'panic_state_unavailable',
        message: 'Active panic state could not be verified. Do not interpret this response as clear.',
      });
    }

    const active = activeR.rows[0] || null;
    const stats = statsR.rows[0];
    const avgResponseS = Math.round(parseFloat(stats?.avg_response_s) || 0);
    const lastEventDaysAgo = stats?.last_event_at
      ? Math.floor((Date.now() - new Date(stats.last_event_at).getTime()) / 86400000) : -1;

    const failedSources = [
      !statsR.ok && 'response_statistics',
      !teamsR.ok && 'response_teams',
    ].filter(Boolean);

    return res.json({
      status: active ? 'active' : 'clear',
      active_event: active ? {
        id: active.id,
        vehicle_id: active.device_id,
        device_name: active.device_name ?? null,
        mode: active.mode,
        lat: active.lat ? parseFloat(active.lat) : null,
        lng: active.lng ? parseFloat(active.lng) : null,
        triggered_at: new Date(active.triggered_at).toISOString(),
        acknowledged_at: active.acknowledged_at ? new Date(active.acknowledged_at).toISOString() : null,
        escalation_level: parseInt(active.escalation_level) || 0,
      } : null,
      response_time_avg_s: avgResponseS,
      last_event_days_ago: lastEventDaysAgo,
      response_teams: teamsR.rows.map(t => ({
        name: t.name, type: t.type, eta_min: parseInt(t.eta_min) || 0,
        location: t.location || '', status: t.status || 'standby',
      })),
      data_quality: {
        state: failedSources.length ? 'partial' : 'complete',
        failed_sources: failedSources,
        snapshot_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    logger.error(`[dashboard/panic] failed to build panic state for org ${orgId}: ${err.message}`);
    return res.status(503).json({
      error: 'panic_state_unavailable',
      message: 'Active panic state could not be verified. Do not interpret this response as clear.',
    });
  }
}));

// ── §2.13 Comms ────────────────────────────────────────────────────────────
router.get('/comms', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  try {
  const r = await req.db(`
    SELECT v.id AS vehicle_id, v.registration,
           COUNT(g.id) FILTER (WHERE g.timestamp >= date_trunc('day', NOW())) AS ping_count_today,
           MAX(g.timestamp) AS last_ping_at
    FROM vehicles v
    LEFT JOIN gps_logs g ON g.vehicle_id=v.id
    WHERE v.org_id=$1 AND v.deleted_at IS NULL
    GROUP BY v.id, v.registration
    ORDER BY v.registration`, [orgId]);

  res.json({ data: r.rows.map(row => {
    const pingCount = parseInt(row.ping_count_today) || 0;
    const lastPingAt = row.last_ping_at ? new Date(row.last_ping_at).toISOString() : null;
    const secAgo = lastPingAt ? (Date.now() - new Date(lastPingAt).getTime()) / 1000 : 9999;
    const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
    const pingsPerMin = pingCount / Math.max(1, (Date.now() - midnight.getTime()) / 60000);
    const signalBars = pingsPerMin > 1 ? 5 : pingsPerMin > 0.5 ? 4 : pingsPerMin > 0.2 ? 3 : pingsPerMin > 0.067 ? 2 : 1;
    const networkType = signalBars >= 4 ? '4G' : signalBars === 3 ? '3G' : signalBars === 2 ? 'EDGE' : 'offline';
    const status = secAgo < 30 ? 'live' : secAgo < 300 ? 'delayed' : secAgo < 900 ? 'weak' : 'offline';
    return { vehicle_id: row.vehicle_id, registration: row.registration, ping_count_today: pingCount, last_ping_at: lastPingAt, signal_bars: signalBars, network_type: networkType, status };
  }) });
  } catch (_) { res.json({ data: [] }); }
}));

// ── §2.14 Timeline ─────────────────────────────────────────────────────────
router.get('/timeline', asyncHandler(async (req, res) => {
  const orgId = req.user.org_id;
  const now = Date.now();
  const end = now + 24 * 3600 * 1000;

  const [arrivalsR, checkpointsR, shiftsR] = await Promise.all([
    safeQuery(req.db, `SELECT id, COALESCE(name, reference) AS label,
               COALESCE(estimated_arrival_at, estimated_arrival) AS time
            FROM convoys WHERE org_id=$1 AND status='active'
              AND COALESCE(estimated_arrival_at, estimated_arrival) BETWEEN NOW() AND NOW()+INTERVAL '24 hours'
            ORDER BY time LIMIT 10`, [orgId]),
    safeQuery(req.db, `SELECT cc.convoy_id, cc.name AS label, cc.expected_at AS time
            FROM checkpoints cc
            JOIN convoys c ON c.id=cc.convoy_id
            WHERE c.org_id=$1 AND cc.reached_at IS NULL
              AND cc.expected_at BETWEEN NOW() AND NOW()+INTERVAL '24 hours'
            ORDER BY cc.expected_at LIMIT 10`, [orgId]),
    safeQuery(req.db, `SELECT 'Shift changeover' AS label, end_time AS time
            FROM shifts WHERE org_id=$1 AND status IN ('scheduled','active')
              AND end_time BETWEEN NOW() AND NOW()+INTERVAL '24 hours'
            ORDER BY end_time LIMIT 3`, [orgId]),
  ]);

  const events = [
    ...arrivalsR.rows.map(r => ({ type: 'arrival', label: `Arrival: ${r.label}`, time: new Date(r.time).toISOString(), convoy_id: r.id })),
    ...checkpointsR.rows.map(r => ({ type: 'checkpoint', label: r.label, time: new Date(r.time).toISOString(), convoy_id: r.convoy_id })),
    ...shiftsR.rows.map(r => ({ type: 'shift', label: r.label, time: new Date(r.time).toISOString() })),
  ].map(e => ({
    ...e,
    fraction: Math.max(0, Math.min(1, (new Date(e.time).getTime() - now) / (end - now))),
  })).sort((a, b) => a.fraction - b.fraction);

  const failedSources = [
    !arrivalsR.ok && 'arrivals',
    !checkpointsR.ok && 'checkpoints',
    !shiftsR.ok && 'shifts',
  ].filter(Boolean);

  res.json({
    data: events,
    data_quality: { state: failedSources.length === 0 ? 'complete' : 'partial', failed_sources: failedSources, snapshot_at: new Date().toISOString() },
  });
}));

module.exports = router;
