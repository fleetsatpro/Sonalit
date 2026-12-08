'use strict';

const NOTIFY_ACTIONS = new Set(['notify_admins', 'notify', 'alert', 'escalate']);
const SIREN_ACTIONS = new Set(['siren', 'trigger_siren']);
const { signCommand } = require('../utils/commandSigning');

async function processSignalLostRule({ query, orgId, device, rule, notifyAdmins, publishAlert, logger = console }) {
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

    const existingAlertId = existing.rows[0]?.id || null;
    const lastSeen = device.telemetry_at || device.last_checkin_at || device.last_seen || null;
    const message = `Guardian device ${device.name || device.id} has not reported a heartbeat for at least 10 minutes.`;
    let alertId = existingAlertId;

    if (!alertId) {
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
      alertId = inserted.rows[0]?.id || null;
    }

    if (!alertId) throw new Error('Guardian signal-loss alert insert returned no id');

    // Notification delivery is idempotent downstream by alert ID. Calling this
    // for an existing unresolved alert lets a failed queue send recover on the
    // next monitor tick without creating duplicate alerts or duplicate emails.
    const notification = typeof notifyAdmins === 'function'
      ? await notifyAdmins({ alertId, orgId, severity: 'medium', deviceId: device.id, message })
      : null;

    if (!existingAlertId && typeof publishAlert === 'function') {
      await publishAlert({
        orgId,
        alertId,
        deviceId: device.id,
        alertType: 'communication',
        severity: 'medium',
        message,
      });
    }

    logger.info?.(`Guardian signal-loss operator alert ${existingAlertId ? 'reconciled' : 'created'} for device ${device.id} org=${orgId}`);
    return {
      kind: existingAlertId ? 'deduped' : 'alert',
      alertId,
      created: !existingAlertId,
      notificationQueued: notification?.queued === true,
    };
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

    const payload = { reason: 'guardian_signal_lost', rule_id: rule.id };
    const inserted = await query(
      `INSERT INTO device_commands
         (org_id,device_id,command,command_type,status,payload,ttl_hours,issued_at,expires_at)
       VALUES ($1,$2,'trigger_siren','trigger_siren','pending',$3::jsonb,1,NOW(),NOW() + INTERVAL '1 hour')
       RETURNING id,issued_at,expires_at`,
      [orgId, device.id, JSON.stringify(payload)],
    );
    const command = inserted.rows[0];
    if (!command?.id) throw new Error('Signal-loss siren command insert returned no id');
    const signature = signCommand(command.id, 'trigger_siren', payload, command.issued_at, command.expires_at);
    await query(
      `UPDATE device_commands SET signature=$1, updated_at=NOW()
        WHERE id=$2 AND org_id=$3`,
      [signature, command.id, orgId],
    );
    logger.warn?.(`Explicit signal-loss siren action queued as a signed command for device ${device.id} org=${orgId}`);
    return { kind: 'siren', commandId: command.id, created: true, signed: true };
  }

  logger.warn?.(`Signal-loss rule ${rule.id} has unsupported action ${action || '(empty)'}; no device command was issued`);
  return { kind: 'skipped', reason: 'unsupported_action' };
}

module.exports = { processSignalLostRule };
