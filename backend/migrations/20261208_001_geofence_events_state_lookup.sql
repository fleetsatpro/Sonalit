-- Use the durable geofence event ledger for state lookups when Redis is not available.
CREATE INDEX IF NOT EXISTS geofence_events_state_lookup
  ON public.geofence_events
  (org_id, geofence_id, vehicle_id, device_id, created_at DESC, id DESC);
