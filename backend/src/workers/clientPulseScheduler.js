'use strict';

const { dispatchClientPulse } = require('../services/email/clientPulseDispatch.service');
const { globalQuery } = require('../config/database');
const { withAdvisoryLock } = require('../utils/workerExecutionGuard');
const logger = require('../utils/logger');

const PULSE_HOURS_EAT = [0, 4, 8, 12, 16, 20];
const EAT_OFFSET_MINUTES = 180;
let lastPulseSlot = null;

function getEatSlot(now = new Date()) {
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const eatMinutes = (utcMinutes + EAT_OFFSET_MINUTES) % 1440;
  return {
    hour: Math.floor(eatMinutes / 60),
    minute: eatMinutes % 60,
    date: new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(now)
  };
}

async function runScheduledClientPulseUnsafe(now = new Date(), { recovery = false } = {}) {
  const { hour, minute, date } = getEatSlot(now);
  if (!recovery && (minute !== 0 || !PULSE_HOURS_EAT.includes(hour))) {
    return { skipped: true, reason: 'not_pulse_slot' };
  }

  let slotHour = hour;
  const slotDate = date;
  if (recovery && !PULSE_HOURS_EAT.includes(slotHour)) {
    slotHour = PULSE_HOURS_EAT.reduce((latest, candidate) => candidate <= hour ? candidate : latest, 0);
  }
  if (recovery && slotHour > hour) slotHour = 0;

  const slotKey = `${slotDate}:${String(slotHour).padStart(2, '0')}:00 EAT`;
  if (slotKey === lastPulseSlot) return { skipped: true, reason: 'slot_already_processed', slotKey };

  const snapshotAt = recovery
    ? new Date(`${slotDate}T${String(slotHour).padStart(2, '0')}:00:00+03:00`)
    : new Date(now);
  snapshotAt.setUTCSeconds(0, 0);

  logger.info(`CDS Client Pulse ${recovery ? 'recovery' : 'scheduled'} dispatch starting: slot=${slotKey} snapshot=${snapshotAt.toISOString()}`);
  const orgs = await globalQuery(`
    SELECT DISTINCT org_id FROM users
    WHERE org_id IS NOT NULL AND deleted_at IS NULL
  `);

  let queued = 0, skipped = 0, failed = 0;
  for (const row of orgs.rows) {
    try {
      const result = await dispatchClientPulse(row.org_id, {
        snapshotAt,
        reason: recovery ? 'scheduled_recovery' : 'scheduled',
      });
      queued += Number(result?.queued || 0);
      skipped += Number(result?.skipped || 0);
      failed += Number(result?.failed || 0);
      logger.info(`CDS Client Pulse org complete: slot=${slotKey} org=${row.org_id} queued=${result?.queued || 0} skipped=${result?.skipped || 0} failed=${result?.failed || 0}`);
    } catch (error) {
      failed += 1;
      logger.error(`CDS Client Pulse org failed: slot=${slotKey} org=${row.org_id} error=${error.message}`);
    }
  }

  if (failed === 0) lastPulseSlot = slotKey;
  else lastPulseSlot = null;

  const result = { slotKey, organizations: orgs.rows.length, queued, skipped, failed, recovery };
  logger.info(`CDS Client Pulse dispatch complete: slot=${slotKey} organizations=${orgs.rows.length} queued=${queued} skipped=${skipped} failed=${failed}`);
  return result;
}

async function runScheduledClientPulse(now = new Date(), options = {}) {
  const guarded = await withAdvisoryLock('sonalit:notification:client-pulse-leader', () =>
    runScheduledClientPulseUnsafe(now, options)
  );
  if (!guarded.locked) {
    logger.info('CDS Client Pulse skipped: another runtime owns the cluster lock');
    return { skipped: true, reason: 'cluster_run_in_progress' };
  }
  return guarded.value;
}

module.exports = { runScheduledClientPulse, getEatSlot };
