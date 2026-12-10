// Recovered from active production Worker v240 bundle.
"use strict";
    var { dispatchClientPulse } = require("../services/email/clientPulseDispatch.service.js");
    var { globalQuery } = require("../config/database.js");
    var { withAdvisoryLock } = require("../utils/workerExecutionGuard.js");
    var logger2 = require("../utils/logger.js");
    var PULSE_HOURS_EAT = [0, 4, 8, 12, 16, 20];
    var EAT_OFFSET_MINUTES = 180;
    var lastPulseSlot = null;
    function getEatSlot(now = /* @__PURE__ */ new Date()) {
      const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
      const eatMinutes = (utcMinutes + EAT_OFFSET_MINUTES) % 1440;
      return {
        hour: Math.floor(eatMinutes / 60),
        minute: eatMinutes % 60,
        date: new Intl.DateTimeFormat("en-CA", {
          timeZone: "Africa/Nairobi",
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).format(now)
      };
    }

    async function runScheduledClientPulseUnsafe(now = /* @__PURE__ */ new Date(), { recovery = false } = {}) {
      const { hour: hour2, minute: minute2, date: date2 } = getEatSlot(now);
      if (!recovery && (minute2 !== 0 || !PULSE_HOURS_EAT.includes(hour2))) {
        return { skipped: true, reason: "not_pulse_slot" };
      }
      let slotHour = hour2;
      const slotDate = date2;
      if (recovery && !PULSE_HOURS_EAT.includes(slotHour)) {
        slotHour = PULSE_HOURS_EAT.reduce((latest, candidate) => candidate <= hour2 ? candidate : latest, 0);
      }
      if (recovery && slotHour > hour2) slotHour = 0;
      const slotKey = `${slotDate}:${String(slotHour).padStart(2, "0")}:00 EAT`;
      if (slotKey === lastPulseSlot) return { skipped: true, reason: "slot_already_processed", slotKey };
      const snapshotAt = recovery ? /* @__PURE__ */ new Date(`${slotDate}T${String(slotHour).padStart(2, "0")}:00:00+03:00`) : new Date(now);
      snapshotAt.setUTCSeconds(0, 0);
      logger2.info(`CDS Client Pulse ${recovery ? "recovery" : "scheduled"} dispatch starting: slot=${slotKey} snapshot=${snapshotAt.toISOString()}`);
      const orgs = await globalQuery(`
    SELECT org_id FROM public.sonalit_list_active_org_ids()
  `);
      let queued = 0, skipped = 0, failed = 0;
      for (const row of orgs.rows) {
        try {
          const result2 = await dispatchClientPulse(row.org_id, {
            snapshotAt,
            reason: recovery ? "scheduled_recovery" : "scheduled"
          });
          queued += Number(result2?.queued || 0);
          skipped += Number(result2?.skipped || 0);
          failed += Number(result2?.failed || 0);
          logger2.info(`CDS Client Pulse org complete: slot=${slotKey} org=${row.org_id} queued=${result2?.queued || 0} skipped=${result2?.skipped || 0} failed=${result2?.failed || 0}`);
        } catch (error) {
          failed += 1;
          logger2.error(`CDS Client Pulse org failed: slot=${slotKey} org=${row.org_id} error=${error.message}`);
        }
      }
      if (failed === 0) lastPulseSlot = slotKey;
      else lastPulseSlot = null;
      const result = { slotKey, organizations: orgs.rows.length, queued, skipped, failed, recovery };
      logger2.info(`CDS Client Pulse dispatch complete: slot=${slotKey} organizations=${orgs.rows.length} queued=${queued} skipped=${skipped} failed=${failed}`);
      return result;
    }

    async function runScheduledClientPulse(now = /* @__PURE__ */ new Date(), options = {}) {
      const guarded = await withAdvisoryLock(
        "sonalit:notification:client-pulse-leader",
        () => runScheduledClientPulseUnsafe(now, options)
      );
      if (!guarded.locked) {
        logger2.info("CDS Client Pulse skipped: another runtime owns the cluster lock");
        return { skipped: true, reason: "cluster_run_in_progress" };
      }
      return guarded.value;
    }

    module.exports = { runScheduledClientPulse, getEatSlot };
