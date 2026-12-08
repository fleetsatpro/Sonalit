'use strict';

const NOTIFY_ACTIONS = new Set(['notify', 'alert', 'escalate']);
const SIREN_ACTIONS = new Set(['siren', 'trigger_siren']);

async function processSignalLostRule({ query, orgId, device, rule, logger = console }) {
  if (typeof query !== 'function') throw new TypeError('query is required');
  if (!orgId || !device?.id || !rule?.id) return { kind: 'skipped', reason: 'missing_identity' };

  const action = String(rule.action || '').trim().toLowerCase();

  if (NOTIFY_ACTIONS.has(action)) {
    const existing = await query(
      `SELECT id
         FROM alerts
        WHERE org_id=$1 AND device_id=$2 AND rule_id=$3
          AND type='communication' AND resolved_at IS NULL AND deleted_at IS NULL
          AND metadata->>'source'='guardian-heartbeat'
          AND metadata->>'eventType'='GUARDIAN_SIGNAL_LOST'
        LIMIT 1`,
      [orgId, device.id, rule.id],
    );
    if (existing.rows.length) return { kind: 'deduped', alertId: existing.rows[0].id };

    const lastSeen = device.telemetry_at || device.last_checkin_at || device.last_seen || null;
    const message = `Guardian device ${device.name || device.id} has not reported a heartbeat for at least 10 minutes.`;
    const inserted = await query(
      `INSERT INTO alerts
         (org_id, device_id, rule_id, type, severity, message, metadata, created_at, updated_at)
       VALUES ($1,$2,$3,'communication','medium',$4,$5::jsonb,NOW(),NOW())
       RETURNING id`,
      [
        orgId,
        device.id,
        rule.id,
        message,
        JSON.stringify({
          source: 'guardian-heartbeat',
          eventType: 'GUARDIAN_SIGNAL_LOST',
          observedAt: new Date().toISOString(),
          lastSeen,
        }),
      ],
    );
    const alertId = inserted.rows[0]?.id;
    logger.info?.(`Guardian signal-loss alert created for device ${device.id} org=${orgId}`);
    return { kind: 'alert', alertId: alertId || null, created: true };
  }

  if (SIREN_ACTIONS.has(action)) {
    const recent = await query(
      `SELECT id
         FROM device_commands
        WHERE org_id=$1 AND device_id=$2 AND command='trigger_siren'
          AND created_at > NOW() - INTERVAL '30 minutes'
        LIMIT 1`,
      [orgId, device.id],
    );
    if (recent.rows.length) return { kind: 'deduped', commandId: recent.rows[0].id };

    const inserted = await query(
      `INSERT INTO device_commands (org_id, device_id, command, status, expires_at)
       VALUES ($1,$2,'trigger_siren','pending',NOW() + INTERVAL '1 hour')
       RETURNING id`,
      [orgId, device.id],
    );
    const commandId = inserted.rows[0]?.id;
    logger.warn?.(`Explicit signal-loss siren action queued for device ${device.id} org=${orgId}`);
    return { kind: 'siren', commandId: commandId || null, created: true };
  }

  logger.warn?.(`Signal-loss rule ${rule.id} has unsupported action ${action || '(empty)'}; no device command was issued`);
  return { kind: 'skipped', reason: 'unsupported_action' };
}

module.exports = { processSignalLostRule };
