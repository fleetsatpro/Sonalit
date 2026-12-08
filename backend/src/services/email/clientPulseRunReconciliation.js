'use strict';

const PULSE_CORRELATION_ID = /^cds-client-pulse:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const FAILED_STATUSES = new Set(['failed', 'bounced', 'suppressed', 'complained']);
const ACCEPTED_STATUSES = new Set(['sent', 'delivered', 'opened', 'clicked']);

/**
 * Rebuilds the aggregate Client Pulse run from its authoritative notification rows.
 * The caller must pass its tenant-scoped transaction client.
 */
async function reconcileClientPulseRun(client, orgId, correlationId) {
  const match = typeof correlationId === 'string' ? PULSE_CORRELATION_ID.exec(correlationId) : null;
  if (!client || !orgId || !match) return { skipped: true, reason: 'not_a_client_pulse_run' };

  const runId = match[1].toLowerCase();

  // Multiple recipients generate separate Resend events. Serialize by run so
  // concurrent webhooks cannot overwrite each other's aggregate notification IDs.
  await client.query(
    'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
    [`sonalit:client-pulse-run:${runId}`]
  );

  const run = await client.query(
    'SELECT id FROM cds_client_pulse_runs WHERE id=$1 AND org_id=$2 FOR UPDATE',
    [runId, orgId]
  );
  if (!run.rows.length) return { skipped: true, reason: 'client_pulse_run_not_found' };

  const result = await client.query(
    `SELECT id, status
       FROM email_notifications
      WHERE org_id=$1
        AND notification_type='cds_client_pulse'
        AND correlation_id=$2
      ORDER BY created_at ASC, id ASC`,
    [orgId, correlationId]
  );
  if (!result.rows.length) return { skipped: true, reason: 'no_client_pulse_notifications' };

  const notificationIds = result.rows.map(row => row.id);
  const statuses = result.rows.map(row => String(row.status || '').toLowerCase());
  const hasFailure = statuses.some(status => FAILED_STATUSES.has(status));
  const allAccepted = statuses.every(status => ACCEPTED_STATUSES.has(status));
  const aggregateStatus = hasFailure ? 'failed' : allAccepted ? 'sent' : 'queued';

  await client.query(
    `UPDATE cds_client_pulse_runs
        SET status=$1,
            email_notification_ids=$2::uuid[],
            updated_at=NOW()
      WHERE id=$3 AND org_id=$4`,
    [aggregateStatus, notificationIds, runId, orgId]
  );

  return {
    skipped: false,
    runId,
    status: aggregateStatus,
    notificationCount: notificationIds.length,
    notificationIds,
  };
}

module.exports = { reconcileClientPulseRun };
