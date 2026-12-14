'use strict';

const { globalQuery } = require('../config/database');
const { withOrg } = require('../utils/orgScopedDb');
const logger = require('../utils/logger');

const PARTITION_TABLES = ['cds_gps_history'];

async function runPartitionRoll() {
  const result = await globalQuery(
    'SELECT public.sonalit_cf_run_partition_roll() AS result',
  );
  const summary = result.rows[0]?.result || {};
  if (Array.isArray(summary.failed_tables) && summary.failed_tables.length) {
    logger.warn(`Partition roll failed for: ${summary.failed_tables.join(', ')}`);
  }
  return summary;
}

async function runPartitionArchive() {
  const result = await globalQuery(
    'SELECT public.sonalit_cf_run_partition_archive() AS result',
  );
  const summary = result.rows[0]?.result || {};
  if (Array.isArray(summary.failed_tables) && summary.failed_tables.length) {
    logger.warn(`Partition archival failed for: ${summary.failed_tables.join(', ')}`);
  }
  return summary;
}

async function runCfoEodFinalization(env = {}) {
  const { isCfoModuleEnabled } = require('../utils/cfoFlag');
  if (!await isCfoModuleEnabled()) return { skipped: true, reason: 'cfo_module_disabled', queued: 0 };

  const isCloudflareRuntime = String(process.env.SONALIT_RUNTIME_PLATFORM || '').toLowerCase() === 'cloudflare'
    || String(process.env.CLOUDFLARE_WORKERS || '').toLowerCase() === 'true'
    || String(process.env.RUNTIME_PROVIDER || '').toLowerCase() === 'cloudflare-workers';
  const cloudflareQueue = isCloudflareRuntime ? env?.CONVOY_REPORT_QUEUE : null;
  const bullQueue = isCloudflareRuntime ? null : require('../config/queue').getQueues().convoyReportQueue;
  if (isCloudflareRuntime && typeof cloudflareQueue?.send !== 'function') {
    return { skipped: true, reason: 'cloudflare_convoy_report_queue_unavailable', queued: 0 };
  }
  if (!isCloudflareRuntime && typeof bullQueue?.add !== 'function') {
    return { skipped: true, reason: 'convoy_report_queue_unavailable', queued: 0 };
  }

  const { rows: orgs } = await globalQuery(
    'SELECT org_id FROM public.sonalit_list_active_org_ids() ORDER BY org_id',
  );
  let queued = 0;
  for (const { org_id: orgId } of orgs) {
    const { rows } = await withOrg(orgId, (client) => client.query(
      `SELECT cdr.convoy_id, cdr.report_date::text, c.timezone
         FROM public.convoy_daily_reports cdr
         JOIN public.convoys c ON c.id = cdr.convoy_id AND c.org_id = $1
        WHERE cdr.org_id = $1
          AND c.status = 'active'
          AND c.deleted_at IS NULL
          AND cdr.status IN ('complete', 'partial')
          AND cdr.pdf_url IS NULL
          AND (
            cdr.report_date < CURRENT_DATE
            OR (
              cdr.report_date = CURRENT_DATE
              AND NOW() AT TIME ZONE COALESCE(c.timezone, 'UTC')
                  > (cdr.report_date + INTERVAL '1 day')::timestamptz
                    AT TIME ZONE COALESCE(c.timezone, 'UTC')
            )
          )
        ORDER BY cdr.report_date, cdr.convoy_id`,
      [orgId],
    ));
    for (const row of rows) {
      const reportData = { convoy_id: row.convoy_id, report_date: row.report_date };
      const jobId = `genReport:${orgId}:${row.convoy_id}:${row.report_date}`;
      if (isCloudflareRuntime) {
        await cloudflareQueue.send({
          id: jobId,
          name: 'generateReport',
          data: reportData,
          enqueuedAt: new Date().toISOString(),
        }, { contentType: 'json' });
      } else {
        await bullQueue.add(
          'generateReport',
          reportData,
          { jobId, removeOnComplete: { count: 200 } },
        );
      }
      queued++;
    }
  }
  if (queued) logger.info(`CFO EOD sweep: queued ${queued} generateReport jobs across ${orgs.length} organisations`);
  return { skipped: false, organisations: orgs.length, queued };
}

async function runRiskZoneStatsRefresh() {
  const result = await globalQuery(
    'SELECT public.sonalit_cf_refresh_risk_zone_stats() AS result',
  );
  return result.rows[0]?.result || { refreshed: false, reason: 'no_result' };
}

async function runRiskOsintSweep() {
  const { runOsintSweep } = require('../utils/riskOsint');
  return runOsintSweep();
}

async function runGdprPurge() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { rows: orgs } = await globalQuery(
    'SELECT org_id FROM public.sonalit_list_active_org_ids() ORDER BY org_id',
  );
  let processed = 0;
  const limit = 100;

  for (const { org_id: orgId } of orgs) {
    const remaining = limit - processed;
    if (remaining <= 0) break;

    const anonymisedIds = await withOrg(orgId, async (client) => {
      const pending = await client.query(
        `SELECT id
           FROM public.users
          WHERE org_id = $1
            AND deletion_requested_at IS NOT NULL
            AND deletion_requested_at < $2
            AND deleted_at IS NULL
          ORDER BY deletion_requested_at
          LIMIT $3`,
        [orgId, cutoff, remaining],
      );
      const ids = [];
      for (const { id } of pending.rows) {
        const updated = await client.query(
          `UPDATE public.users
              SET email = 'deleted-' || id || '@purged.invalid',
                  name = '[deleted]',
                  deletion_requested_at = NULL,
                  deleted_at = NOW()
            WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL
          RETURNING id`,
          [id, orgId],
        );
        if (updated.rows.length) ids.push(id);
      }
      return ids;
    });

    for (const userId of anonymisedIds) {
      // This narrow SECURITY DEFINER function is intentionally granted to the
      // runtime role, not sonalit_app; invoke after the tenant transaction ends.
      try {
        await globalQuery('SELECT public.sonalit_revoke_user_refresh_tokens($1)', [userId]);
      } catch (error) {
        logger.error(`GDPR token revocation failed for user ${userId}: ${error.message}`);
      }
      processed++;
      logger.info(`GDPR purge: anonymised user ${userId}`);
    }
    if (processed >= limit) break;
  }
  return { processed, organisations: orgs.length };
}

async function runSyncRetention() {
  const { rows: orgs } = await globalQuery(
    'SELECT org_id FROM public.sonalit_list_active_org_ids() ORDER BY org_id',
  );
  const changeDays = Math.max(1, Math.min(365, Number(process.env.SYNC_CHANGE_LOG_RETENTION_DAYS || 30)));
  const operationDays = Math.max(changeDays, Math.min(3650, Number(process.env.SYNC_OPERATION_RETENTION_DAYS || 180)));
  const chunkSize = 10000;
  let changes = 0;
  let operations = 0;

  for (const { org_id: orgId } of orgs) {
    for (;;) {
      const result = await withOrg(orgId, (client) => client.query(
        `DELETE FROM public.sync_change_log
          WHERE org_id = $1
            AND seq IN (
              SELECT seq
                FROM public.sync_change_log
               WHERE org_id = $1
                 AND changed_at < NOW() - ($2::int * INTERVAL '1 day')
               ORDER BY seq
               LIMIT $3
            )`,
        [orgId, changeDays, chunkSize],
      ));
      changes += result.rowCount || 0;
      if ((result.rowCount || 0) < chunkSize) break;
    }

    for (;;) {
      const result = await withOrg(orgId, (client) => client.query(
        `DELETE FROM public.sync_operations AS target
          WHERE target.org_id = $1
            AND target.ctid IN (
              SELECT source.ctid
                FROM public.sync_operations AS source
               WHERE source.org_id = $1
                 AND source.server_received_at < NOW() - ($2::int * INTERVAL '1 day')
                 AND source.status <> 'claimed'
               ORDER BY source.server_received_at
               LIMIT $3
            )`,
        [orgId, operationDays, chunkSize],
      ));
      operations += result.rowCount || 0;
      if ((result.rowCount || 0) < chunkSize) break;
    }
  }

  if (changes || operations) {
    logger.info(`Sync retention: pruned ${changes} change-log rows and ${operations} operation rows across ${orgs.length} organisations`);
  }
  return { organisations: orgs.length, changes, operations };
}

async function runSjmDailyReports() {
  // Do not load the SJM router/scheduler dependency tree until an explicit
  // tenant allowlist exists. Empty means disabled, never discover tenants.
  if (!String(process.env.SJM_REPORT_SCHEDULER_ORG_IDS || '').trim()) {
    return { organisations: 0, generated: 0, skipped: 0, errors: 0, disabled: true };
  }
  const { configuredOrgIds, runScheduledDailyReports } = require('../services/sjmDailyReportScheduler');
  const orgIds = configuredOrgIds();
  if (!orgIds.length) return { organisations: 0, generated: 0, skipped: 0, errors: 0, disabled: true };
  return runScheduledDailyReports({ orgIds, now: new Date() });
}

async function runCdsIntelligenceScan() {
  const aiClient = require('../utils/aiClient');
  if (!aiClient.hasAnyProvider()) return { organisations: 0, inserted: 0, skipped: true, reason: 'no_ai_provider' };
  const { runIntelligenceScan } = require('../utils/cdsIntelligence');
  const { rows } = await globalQuery(
    'SELECT org_id FROM public.sonalit_list_active_cds_org_ids() ORDER BY org_id LIMIT 50',
  );
  let inserted = 0;
  for (const { org_id: orgId } of rows) {
    if (!orgId) continue;
    try {
      const count = await withOrg(orgId, async (client) => {
        // Cloudflare Queue delivery is at-least-once. Claim the per-tenant scan
        // in the transaction before making AI calls or inserting alerts.
        const claim = await client.query(
          'SELECT pg_try_advisory_xact_lock(hashtextextended($1, 0)) AS acquired',
          [`cds-intelligence-scan:${orgId}`],
        );
        if (!claim.rows[0]?.acquired) return 0;
        return runIntelligenceScan((sql, params) => client.query(sql, params), orgId);
      });
      inserted += Number(count || 0);
    } catch (error) {
      logger.warn(`CDS intelligence scan failed org=${orgId}: ${error.message}`);
    }
  }
  return { organisations: rows.length, inserted, skipped: false };
}

module.exports = {
  runPartitionRoll,
  runPartitionArchive,
  runCfoEodFinalization,
  runRiskZoneStatsRefresh,
  runRiskOsintSweep,
  runGdprPurge,
  runSyncRetention,
  runSjmDailyReports,
  runCdsIntelligenceScan,
};
