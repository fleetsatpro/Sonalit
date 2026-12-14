'use strict';

const crypto = require('crypto');
const logger = require('../utils/logger');

async function processDeviceJob(job) {
  const { query, globalQuery } = require('../config/database');
  const { withOrg } = require('../utils/orgScopedDb');

  if (job.name === 'device:ping') {
    const { device_id, org_id } = job.data || {};
    if (!org_id || !device_id) throw new Error('device:ping missing tenant or device identity');

    const payload = { reason: 'device_ping' };
    await withOrg(org_id, async () => {
      const { rows } = await query(
        `INSERT INTO device_commands
           (org_id, device_id, command, command_type, status, payload, ttl_hours, issued_at, expires_at)
         VALUES ($1, $2, 'request_location', 'request_location', 'pending', $3::jsonb, 1, NOW(), NOW() + INTERVAL '1 hour')
         RETURNING id, issued_at, expires_at`,
        [org_id, device_id, JSON.stringify(payload)]
      );
      const command = rows[0];
      if (!command?.id) throw new Error('device:ping command insert returned no id');

      const { signCommand } = require('../utils/commandSigning');
      const signature = signCommand(command.id, 'request_location', payload, command.issued_at, command.expires_at);
      await query(
        `UPDATE device_commands
            SET signature = $1, updated_at = NOW()
          WHERE id = $2 AND org_id = $3`,
        [signature, command.id, org_id]
      );
    });

    logger.info(`device:ping queued signed request_location for device ${device_id} org=${org_id}`);
    return;
  }

  if (job.name === 'device:heartbeat_check') {
    // Enumerate tenant IDs only through the reviewed security-definer function;
    // all device/rule reads and side effects remain inside each tenant RLS scope.
    const orgs = await globalQuery(
      `SELECT org_id FROM public.sonalit_list_active_org_ids() ORDER BY org_id`
    );
    const { processSignalLostRule } = require('./guardianSignalLoss');

    for (const { org_id: orgId } of orgs.rows || []) {
      await withOrg(orgId, async () => {
        const devices = await query(
          `SELECT gd.id, gd.org_id, gd.name, gd.telemetry_at, gd.last_checkin_at,
                  gd.last_seen, gd.created_at
             FROM guardian_devices gd
            WHERE gd.org_id = $1
              AND GREATEST(
                    COALESCE(gd.telemetry_at, '-infinity'::timestamptz),
                    COALESCE(gd.last_checkin_at, '-infinity'::timestamptz),
                    COALESCE(gd.last_seen, '-infinity'::timestamptz),
                    COALESCE(gd.created_at, '-infinity'::timestamptz)
                  ) < NOW() - INTERVAL '10 minutes'
              AND gd.deleted_at IS NULL
              AND gd.status = 'active'`,
          [orgId]
        );

        if (!devices.rows.length) return;
        const rule = await query(
          `SELECT id, action
             FROM alert_rules
            WHERE org_id = $1 AND trigger = 'signal_lost' AND enabled = true
            ORDER BY created_at ASC
            LIMIT 1`,
          [orgId]
        );
        if (!rule.rows.length) return;

        for (const device of devices.rows) {
          await processSignalLostRule({
            query,
            orgId,
            device,
            rule: rule.rows[0],
            logger,
          });
        }
      });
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

const INTELLIGENCE_TENANT_STAGES = ['news-mesh', 'collection', 'extended', 'fusion', 'regional', 'agents', 'enrichment'];

async function dispatchIntelligenceCycle(env) {
  const queue = env?.INTELLIGENCE_QUEUE;
  if (!queue || typeof queue.sendBatch !== 'function') throw new Error('Intelligence queue producer is unavailable');
  const { globalQuery } = require('../config/database');
  const { rows } = await globalQuery('SELECT org_id FROM public.sonalit_list_active_org_ids() ORDER BY org_id');
  const orgIds = [...new Set((rows || []).map(row => String(row.org_id || '').trim()).filter(Boolean))];
  if (!orgIds.length) return { organizations: 0, dispatched: 0 };
  const messages = orgIds.map(orgId => ({
    body: {
      id: crypto.randomUUID(),
      name: 'intelligence:tenant-cycle',
      data: { org_id: orgId, stage: INTELLIGENCE_TENANT_STAGES[0], stage_index: 0 },
      enqueuedAt: new Date().toISOString(),
    },
    contentType: 'json',
  }));
  for (let offset = 0; offset < messages.length; offset += 100) {
    await queue.sendBatch(messages.slice(offset, offset + 100));
  }
  logger.info(`Intelligence cycle dispatched tenant pipelines: organisations=${orgIds.length}, stages_per_org=${INTELLIGENCE_TENANT_STAGES.length}`);
  return { organizations: orgIds.length, dispatched: messages.length };
}

async function processIntelligenceTenantStage(job, env) {
  const orgId = String(job.data?.org_id || '').trim();
  const stage = String(job.data?.stage || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(orgId)) throw new Error('Intelligence tenant stage requires a valid org_id');
  const stageIndex = INTELLIGENCE_TENANT_STAGES.indexOf(stage);
  if (stageIndex < 0) throw new Error(`Unsupported intelligence tenant stage: ${stage}`);

  const startedAt = Date.now();
  let result = null;
  switch (stage) {
    case 'news-mesh':
      result = await require('../utils/tenantContext').runWithOrgContext(orgId, () =>
        require('../utils/intelligenceNewsMesh').collectForOrg(orgId));
      break;
    case 'collection':
      result = await require('../utils/collectionFabric').collectForOrg(orgId);
      break;
    case 'extended':
      result = await require('../utils/tenantContext').runWithOrgContext(orgId, () =>
        require('../utils/intelligenceFusionRuntime').collectExtendedProviders(orgId));
      break;
    case 'fusion':
      result = await require('../utils/tenantContext').runWithOrgContext(orgId, () =>
        require('../utils/intelligenceFusionRuntime').fuseOrg(orgId, { skipExtendedProviders: true }));
      break;
    case 'regional':
      result = await require('../utils/regionalIncidentFabric').runRegionalIncidentSweep(orgId);
      break;
    case 'agents': {
      const rows = await require('../utils/intelligenceAgents').runIntelligenceAgents({ orgIds: [orgId], includePublications: false });
      result = rows.find(row => String(row.org_id) === orgId) || null;
      if (result?.error) throw new Error(`Intelligence agents failed for tenant: ${result.error}`);
      break;
    }
    case 'enrichment': {
      result = await require('../utils/tenantContext').runWithOrgContext(orgId, () =>
        require('../utils/intelligenceAdvancedRuntime').enrichOrg(orgId));
      if (result?.error) throw new Error(`Intelligence enrichment failed for tenant: ${result.error}`);
      break;
    }
  }

  const nextIndex = stageIndex + 1;
  const nextStage = INTELLIGENCE_TENANT_STAGES[nextIndex] || null;
  if (nextStage) {
    const queue = env?.INTELLIGENCE_QUEUE;
    if (!queue || typeof queue.send !== 'function') throw new Error('Intelligence queue producer is unavailable for next stage');
    await queue.send({
      id: crypto.randomUUID(),
      name: 'intelligence:tenant-cycle',
      data: { org_id: orgId, stage: nextStage, stage_index: nextIndex },
      enqueuedAt: new Date().toISOString(),
    }, { contentType: 'json' });
  }
  logger.info(`Intelligence tenant stage complete: org=${orgId}, stage=${stage}, next=${nextStage || 'complete'}, duration_ms=${Date.now() - startedAt}`);
  return { org_id: orgId, stage, next_stage: nextStage, duration_ms: Date.now() - startedAt, result };
}

async function processQueueJob(queueName, message, env = {}) {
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
        return require('./cloudflareScheduledJobs').runCfoEodFinalization(env);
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

      if (job.name === 'intelligence:cycle') return dispatchIntelligenceCycle(env);
      if (job.name === 'intelligence:tenant-cycle') return processIntelligenceTenantStage(job, env);
      require('../utils/productionRiskIntelligencePatches.cjs');
      const intelligence = require('./worker.intelligence');
      if (job.name === 'intelligence:spatial') return intelligence.evaluateSpatialEye('cloudflare-cron');
      if (job.name === 'intelligence:publication-recovery') return intelligence.runPublicationRecovery('cloudflare-cron');
      if (job.name === 'intelligence:publication-boundary') return intelligence.runPublicationBoundary('cloudflare-cron');
      throw new Error(`Unsupported intelligence job: ${job.name}`);
    }

    default:
      throw new Error(`Unknown Sonalit queue: ${queueName}`);
  }
}

module.exports = { processQueueJob, dispatchIntelligenceCycle, processIntelligenceTenantStage };
