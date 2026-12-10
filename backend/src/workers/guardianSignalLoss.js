'use strict';

const NOTIFY_ACTIONS = new Set(['notify_admins', 'notify', 'alert', 'escalate']);
const SIREN_ACTIONS = new Set(['siren', 'trigger_siren']);
const { signCommand } = require('../utils/commandSigning');

const DEFAULT_SIGNAL_LOST_THRESHOLD_MINUTES = 10;
const MAX_SIGNAL_LOST_THRESHOLD_MINUTES = 1440;

function getSignalLostThresholdMinutes(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_SIGNAL_LOST_THRESHOLD_MINUTES;
  return Math.min(MAX_SIGNAL_LOST_THRESHOLD_MINUTES, Math.max(1, Math.floor(parsed)));
}

function latestDeviceActivityAt(device) {
  const timestamps = [device?.telemetry_at, device?.last_checkin_at, device?.last_seen, device?.created_at]
    .filter(Boolean)
    .map(value => new Date(value).getTime())
    .filter(Number.isFinite);
  if (!timestamps.length) return null;
  return new Date(Math.max(...timestamps)).toISOString();
}

function isSignalLostDue(device, thresholdMinutes, now = Date.now()) {
  const lastActivity = latestDeviceActivityAt(device);
  if (!lastActivity) return false;
  return now - Date.parse(lastActivity) >= getSignalLostThresholdMinutes(thresholdMinutes) * 60000;
}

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

    const thresholdMinutes = getSignalLostThresholdMinutes(rule.threshold);
    const lastSeen = latestDeviceActivityAt(device);
    const message = `Guardian device ${device.name || device.id} has reported no activity for at least ${thresholdMinutes} minutes.`;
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

module.exports = {
  processSignalLostRule,
  getSignalLostThresholdMinutes,
  latestDeviceActivityAt,
  isSignalLostDue,
};
