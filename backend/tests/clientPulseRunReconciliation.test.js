const { reconcileClientPulseRun } = require('../src/services/email/clientPulseRunReconciliation');

const ORG_ID = '00000000-0000-0000-0000-000000000001';
const RUN_ID = '673caadc-5f64-43f7-a63c-5ffb6e96baa6';
const CORRELATION_ID = `cds-client-pulse:${RUN_ID}`;

function makeClient(statuses, { runExists = true } = {}) {
  const updates = [];
  const client = {
    query: jest.fn(async (sql, params = []) => {
      if (/pg_advisory_xact_lock/i.test(sql)) return { rows: [] };
      if (/SELECT id FROM cds_client_pulse_runs/i.test(sql)) {
        return { rows: runExists ? [{ id: RUN_ID }] : [] };
      }
      if (/SELECT id, status[\\s\\S]*FROM email_notifications/i.test(sql)) {
        return {
          rows: statuses.map((status, index) => ({
            id: `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`,
            status,
          })),
        };
      }
      if (/UPDATE cds_client_pulse_runs/i.test(sql)) {
        updates.push({ status: params[0], notificationIds: params[1], runId: params[2], orgId: params[3] });
        return { rowCount: 1, rows: [] };
      }
      throw new Error(`Unexpected SQL in Client Pulse reconciliation test: ${sql}`);
    }),
  };
  return { client, updates };
}

describe('Client Pulse aggregate run reconciliation', () => {
  test('marks a run sent and repairs its notification ID array when every email is accepted', async () => {
    const { client, updates } = makeClient(['delivered', 'sent', 'opened']);

    const result = await reconcileClientPulseRun(client, ORG_ID, CORRELATION_ID);

    expect(result).toMatchObject({ skipped: false, runId: RUN_ID, status: 'sent', notificationCount: 3 });
    expect(client.query).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [`sonalit:client-pulse-run:${RUN_ID}`],
    );
    expect(updates).toHaveLength(1);
    expect(updates[0].status).toBe('sent');
    expect(updates[0].notificationIds).toHaveLength(3);
    expect(updates[0].runId).toBe(RUN_ID);
    expect(updates[0].orgId).toBe(ORG_ID);
  });

  test('marks the run failed when any recipient has a terminal provider failure', async () => {
    const { client, updates } = makeClient(['delivered', 'bounced']);

    const result = await reconcileClientPulseRun(client, ORG_ID, CORRELATION_ID);

    expect(result.status).toBe('failed');
    expect(updates[0].status).toBe('failed');
    expect(updates[0].notificationIds).toHaveLength(2);
  });

  test('keeps the run queued while any recipient is still pending or delayed', async () => {
    const { client, updates } = makeClient(['delivered', 'queued', 'delivery_delayed']);

    const result = await reconcileClientPulseRun(client, ORG_ID, CORRELATION_ID);

    expect(result.status).toBe('queued');
    expect(updates[0].status).toBe('queued');
  });

  test('does not touch a run from a malformed or unrelated correlation ID', async () => {
    const { client, updates } = makeClient(['delivered']);

    const result = await reconcileClientPulseRun(client, ORG_ID, 'panic:123');

    expect(result).toMatchObject({ skipped: true, reason: 'not_a_client_pulse_run' });
    expect(client.query).not.toHaveBeenCalled();
    expect(updates).toHaveLength(0);
  });

  test('does not update a run that is not in the supplied tenant', async () => {
    const { client, updates } = makeClient(['delivered'], { runExists: false });

    const result = await reconcileClientPulseRun(client, ORG_ID, CORRELATION_ID);

    expect(result).toMatchObject({ skipped: true, reason: 'client_pulse_run_not_found' });
    expect(updates).toHaveLength(0);
    expect(client.query).toHaveBeenCalledTimes(2);
  });
});
