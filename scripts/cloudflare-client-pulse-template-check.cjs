'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const runtimeKey = 'SONALIT_RUNTIME_PLATFORM';
const originalRuntime = process.env[runtimeKey];
process.env[runtimeKey] = 'cloudflare';

async function main() {
  const templateBase64 = require('../backend/src/services/email/clientPulseWorkbookTemplate');
  const templateBytes = Buffer.from(templateBase64, 'base64');
  assert.equal(templateBytes.length, 10275, 'Embedded XLSX template byte length changed');

  const gitBlobSha = crypto.createHash('sha1')
    .update(Buffer.concat([Buffer.from('blob ' + templateBytes.length + '\0'), templateBytes]))
    .digest('hex');
  assert.equal(gitBlobSha, 'c37a4d8a3850a6a1a793b0d49a2da1b51db873d9',
    'Embedded Client Pulse XLSX must match the tracked source workbook exactly');

  const { buildManifestWorkbook } = require('../backend/src/services/email/clientPulseWorkbook.service');
  const workbook = await buildManifestWorkbook([{
    booking_number: 'CI-CLIENT-PULSE-001',
    file_reference: 'CI-BOOKING-REF',
    vessel: 'TEST VESSEL',
    commodity: 'CI VALIDATION',
    container_number: 'TESTU1234567',
    iso_type: '40HC',
    seal_number: 'SEAL-CI',
    status: 'in_transit',
    clamped_at: new Date('2026-12-11T00:00:00.000Z'),
    lock_number: 'LOCK-CI',
    yard_status: 'Outbound',
    transporter: 'CI Transport',
    horse_reg: 'KXX 001A',
    trailer_reg: 'ZXX 001B',
    driver_name: 'CI Test Driver',
    driver_contact: '+254700000000',
    invoiced: true,
  }], new Date('2026-12-11T00:00:00.000Z'));

  assert.ok(Buffer.isBuffer(workbook), 'Workbook generator must return a Buffer');
  assert.equal(workbook.subarray(0, 4).toString('hex'), '504b0304',
    'Generated Client Pulse workbook must be a valid ZIP/XLSX container');
  assert.ok(workbook.length > 5000, 'Generated workbook is unexpectedly small');

  console.log('PASS: Cloudflare Client Pulse workbook generated from the exact tracked XLSX template without __dirname or filesystem reads.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  if (originalRuntime === undefined) delete process.env[runtimeKey];
  else process.env[runtimeKey] = originalRuntime;
});
