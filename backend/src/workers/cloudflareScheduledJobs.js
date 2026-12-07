'use strict';

const { globalQuery } = require('../config/database');
const { withOrg } = require('../utils/orgScopedDb');
const logger = require('../utils/logger');

const PARTITION_TABLES = ['gps_logs', 'audit_logs', 'outbox'];

async function runPartitionRoll() {
  let createdOrVerified = 0;
  for (const table of PARTITION_TABLES) {
    try {
      await globalQuery('SELECT ensure_future_partitions($1, 3)', [table]);
      await globalQuery(
        `INSERT INTO partition_health (table_name, checked_at, partitions_ok)
         VALUES ($1, NOW(), true)
         ON CONFLICT (table_name) DO UPDATE SET checked_at = NOW(), partitions_ok = true`,
        [table],
      );
      createdOrVerified++;
    } catch (error) {
      logger.warn(`Partition roll failed for ${table}: ${error.message}`);
      await globalQuery(
        `INSERT INTO partition_health (table_name, checked_at, partitions_ok)
         VALUES ($1, NOW(), false)
         ON CONFLICT (table_name) DO UPDATE SET checked_at = NOW(), partitions_ok = false`,
        [table],
      ).catch(() => {});
    }
  }
  return { tables: PARTITION_TABLES.length, createdOrVerified };
}

async function runPartitionArchive() {
  const { rows } = await globalQuery(
    'SELECT table_name, retain_months FROM partition_retention ORDER BY table_name',
  ).catch(() => ({ rows: [] }));
  let dropped = 0;
  for (const { table_name, retain_months } of rows) {
    try {
      const result = await globalQuery(
        'SELECT drop_old_partitions($1, $2) AS dropped',
        [table_name, retain_months],
      );
      dropped += Number(result.rows[0]?.dropped || 0);
    } catch (error) {
      logger.warn(`Partition archival failed for ${table_name}: ${error.message}`);
    }
  }
  return { policies: rows.length, dropped };
}

async function runCfoEodFinalization() {
  const { isCfoModuleEnabled } = require('../utils/cfoFlag');
  if (!await isCfoModuleEnabled()) return { skipped: true, reason: 'cfo_module_disabled', queued: 0 };
  const { convoyReportQueue } = require('../config/queue').getQueues();
  if (!convoyReportQueue) return { skipped: true, reason: 'convoy_report_queue_unavailable', queued: 0 };

  const { rows } = await globalQuery(
    `SELECT cdr.convoy_id, cdr.report_date::text, c.timezone
       FROM convoy_daily_reports cdr
       JOIN convoys c ON c.id = cdr.convoy_id
      WHERE c.status = 'active'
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
    [],
  );
  let queued = 0;
  for (const row of rows) {
    await convoyReportQueue.add(
      'generateReport',
      { convoy_id: row.convoy_id, report_date: row.report_date },
      { jobId: `genReport:${row.convoy_id}:${row.report_date}`, removeOnComplete: { count: 200 } },
    );
    queued++;
  }
  if (queued) logger.info(`CFO EOD sweep: queued ${queued} generateReport jobs`);
  return { skipped: false, queued };
}

async function runRiskZoneStatsRefresh() {
  await globalQuery('REFRESH MATERIALIZED VIEW CONCURRENTLY risk_zone_stats');
  return { refreshed: true };
}

async function runRiskOsintSweep() {
  const { runOsintSweep } = require('../utils/riskOsint');
  return runOsintSweep();
}

async function runGdprPurge() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const pending = await globalQuery(
    'SELECT id FROM users WHERE deletion_requested_at IS NOT NULL AND deletion_requested_at < $1 AND deleted_at IS NULL ORDER BY deletion_requested_at LIMIT 100',
    [cutoff],
  );
  let processed = 0;
  for (const { id } of pending.rows) {
    await globalQuery(
      `UPDATE users
          SET email = 'deleted-' || id || '@purged.invalid',
              name = '[deleted]',
              deletion_requested_at = NULL,
              deleted_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    await globalQuery('SELECT public.sonalit_revoke_user_refresh_tokens($1)', [id]);
    processed++;
    logger.info(`GDPR purge: anonymised user ${id}`);
  }
  return { processed };
}

async function runSyncRetention() {
  const { runRetention } = require('../sync/retention');
  return runRetention();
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
      const count = await withOrg(orgId, (client) =>
        runIntelligenceScan((sql, params) => client.query(sql, params), orgId),
      );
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
