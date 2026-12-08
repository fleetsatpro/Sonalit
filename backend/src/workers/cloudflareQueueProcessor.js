'use strict';

const logger = require('../utils/logger');

async function processDeviceJob(job) {
  const { query, globalQuery } = require('../config/database');
  const { withOrg } = require('../utils/orgScopedDb');

  if (job.name === 'device:ping') {
    const { device_id, org_id } = job.data || {};
    if (!org_id || !device_id) throw new Error('device:ping missing tenant or device identity');
    await withOrg(org_id, () => query(
      `INSERT INTO device_commands (org_id, device_id, command, status, expires_at)
       VALUES ($1, $2, 'request_location', 'pending', NOW() + INTERVAL '1 hour')`,
      [org_id, device_id]
    ));
    logger.info(`device:ping queued request_location for device ${device_id}`);
    return;
  }

  if (job.name === 'device:heartbeat_check') {
    const orgs = await globalQuery(
      `SELECT org_id FROM public.sonalit_list_active_org_ids()`
    );
    for (const { org_id: orgId } of orgs.rows) {
      const devices = await withOrg(orgId, () => query(
        `SELECT gd.id, gd.org_id FROM guardian_devices gd
         WHERE gd.org_id = $1 AND gd.telemetry_at < NOW() - INTERVAL '10 minutes'
           AND gd.deleted_at IS NULL AND gd.status = 'active'`,
        [orgId]
      ));
      for (const device of devices.rows) {
        await withOrg(orgId, async () => {
          const rule = await query(
            `SELECT id FROM alert_rules WHERE org_id = $1 AND trigger = 'signal_lost' AND enabled = true LIMIT 1`,
            [orgId]
          );
          if (!rule.rows.length) return;
          const recent = await query(
            `SELECT id FROM device_commands WHERE org_id = $1 AND device_id = $2 AND command = 'trigger_siren'
             AND created_at > NOW() - INTERVAL '30 minutes' LIMIT 1`,
            [orgId, device.id]
          );
          if (recent.rows.length) return;
          await query(
            `INSERT INTO device_commands (org_id, device_id, command, status, expires_at)
             VALUES ($1, $2, 'trigger_siren', 'pending', NOW() + INTERVAL '1 hour')`,
            [orgId, device.id]
          );
          logger.info(`heartbeat_check: trigger_siren issued for offline device ${device.id} org=${orgId}`);
        });
      }
    }
    return;
  }
  throw new Error(`Unsupported device job: ${job.name}`);
}

async function processKnoxJob(job) {
  const { globalQuery } = require('../config/database');
  const { withOrg } = require('../utils/orgScopedDb');
  if (job.name !== 'knox:finalize_recording') throw new Error(`Unsupported Knox job: ${job.name}`);
  const { session_id } = job.data || {};
  if (!session_id) throw new Error('Knox finalize job missing session_id');
  const owner = await globalQuery(
    `SELECT public.sonalit_resolve_org_id('knox_session', $1) AS org_id`,
    [session_id]
  );
  const orgId = owner.rows[0]?.org_id;
  if (!orgId) throw new Error('Knox session has no tenant scope');
  await withOrg(orgId, (client) => client.query(
    `UPDATE knox_remote_sessions SET status = 'ended' WHERE id = $1 AND status != 'ended'`,
    [session_id]
  ));
  logger.info(`Knox session ${session_id} finalized`);
}

async function processQueueJob(queueName, message) {
  if (!message || typeof message.name !== 'string') throw new Error('Invalid queue job envelope');
  const job = { id: message.id || null, name: message.name, data: message.data || {} };

  switch (queueName) {
    case 'sonalit-gps':
      return require('./gpsWorker').processGPS(job);

    case 'sonalit-alert':
      if (job.name === 'alert:battery_low') {
        const { device_id, battery_pct, org_id } = job.data;
        logger.info(`Battery low alert: device ${device_id} at ${battery_pct}% for org ${org_id}`);
        return;
      }
      return require('./alertWorker').processAlert(job);

    case 'sonalit-notification':
      if (job.name === 'client-pulse:run') {
        return require('./clientPulseScheduler').runScheduledClientPulse(new Date());
      }
      if (job.name !== 'notify') throw new Error(`Unsupported notification job: ${job.name}`);
      return require('./notificationWorker').processNotification(job);

    case 'sonalit-email':
      return require('./resendEmailWorker').processEmail(job);

    case 'sonalit-convoy-report': {
      require('../utils/r2ProxyBootstrap.cjs');
      const reports = require('./convoyReportWorker');
      if (job.name === 'checkProgress') return reports.handleCheckProgress(job.data);
      if (job.name === 'generateReport') return reports.handleGenerateReport(job.data);
      if (job.name === 'generatePDFReport') {
        return reports.handleGenerateReport({
          convoy_id: job.data.convoy_id,
          report_date: job.data.report_date || job.data.date,
          force: true,
        });
      }
      if (job.name === 'scheduledRecount') return reports.handleScheduledRecount();
      if (job.name === 'convoy:eod-finalization') {
        return require('./cloudflareScheduledJobs').runCfoEodFinalization();
      }
      throw new Error(`Unsupported convoy report job: ${job.name}`);
    }

    case 'sonalit-convoy-archive': {
      require('../utils/r2ProxyBootstrap.cjs');
      const reports = require('./convoyReportWorker');
      if (job.name === 'generateArchive') return reports.handleGenerateArchive(job.data);
      throw new Error(`Unsupported convoy archive job: ${job.name}`);
    }

    case 'sonalit-device':
      if (job.name === 'guardian:command-expiry') return require('../routes/guardian').runCommandExpiryJob();
      if (job.name === 'guardian:dms-monitor') return require('../routes/guardian').runDmsMonitorJob();
      if (job.name === 'guardian:panic-escalation') return require('../routes/guardian').runPanicEscalationJob();
      return processDeviceJob(job);

    case 'sonalit-knox':
      return processKnoxJob(job);

    case 'sonalit-intelligence': {
      const scheduled = require('./cloudflareScheduledJobs');
      if (job.name === 'system:partition-roll') return scheduled.runPartitionRoll();
      if (job.name === 'system:partition-archive') return scheduled.runPartitionArchive();
      if (job.name === 'system:risk-zone-refresh') return scheduled.runRiskZoneStatsRefresh();
      if (job.name === 'system:risk-osint') return scheduled.runRiskOsintSweep();
      if (job.name === 'system:gdpr-purge') return scheduled.runGdprPurge();
      if (job.name === 'system:sync-retention') return scheduled.runSyncRetention();
      if (job.name === 'system:sjm-daily-reports') return scheduled.runSjmDailyReports();
      if (job.name === 'system:cds-intelligence-scan') return scheduled.runCdsIntelligenceScan();

      require('../utils/productionRiskIntelligencePatches.cjs');
      const intelligence = require('./worker.intelligence');
      if (job.name === 'intelligence:cycle') return intelligence.cycle('cloudflare-cron');
      if (job.name === 'intelligence:spatial') return intelligence.evaluateSpatialEye('cloudflare-cron');
      if (job.name === 'intelligence:publication-recovery') return intelligence.runPublicationRecovery('cloudflare-cron');
      if (job.name === 'intelligence:publication-boundary') return intelligence.runPublicationBoundary('cloudflare-cron');
      throw new Error(`Unsupported intelligence job: ${job.name}`);
    }

    default:
      throw new Error(`Unknown Sonalit queue: ${queueName}`);
  }
}

module.exports = { processQueueJob };
