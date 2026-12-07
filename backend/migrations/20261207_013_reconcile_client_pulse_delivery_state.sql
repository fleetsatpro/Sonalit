-- Reconcile historical Client Pulse run state from delivery evidence.
-- A run is marked sent only when at least one correlated Client Pulse email
-- exists and every such email is already sent or delivered. Queued/failed
-- email notifications and runs without delivery evidence remain unchanged.
WITH per_run AS (
  SELECT
    r.id,
    COUNT(en.id) AS notification_count,
    BOOL_AND(en.status IN ('sent', 'delivered')) AS all_notifications_sent
  FROM public.cds_client_pulse_runs r
  JOIN public.email_notifications en
    ON en.org_id = r.org_id
   AND en.correlation_id = 'cds-client-pulse:' || r.id::text
   AND en.notification_type = 'cds_client_pulse'
  WHERE r.status = 'queued'
  GROUP BY r.id
)
UPDATE public.cds_client_pulse_runs r
   SET status = 'sent',
       updated_at = NOW()
  FROM per_run p
 WHERE p.id = r.id
   AND r.status = 'queued'
   AND p.notification_count > 0
   AND p.all_notifications_sent IS TRUE;
