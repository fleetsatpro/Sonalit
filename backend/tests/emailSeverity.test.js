'use strict';

const { normalizeEmailLedgerSeverity } = require('../src/services/email/severity');

describe('email ledger severity normalization', () => {
  test.each([
    ['critical', 'critical'],
    ['CRITICAL', 'critical'],
    ['high', 'high'],
    ['low', 'low'],
    ['normal', 'normal'],
    ['medium', 'normal'],
    ['moderate', 'normal'],
    [null, 'normal'],
    [undefined, 'normal'],
    ['', 'normal'],
    ['unexpected', 'normal'],
  ])('maps %p to %p without inventing a higher priority', (input, expected) => {
    expect(normalizeEmailLedgerSeverity(input)).toBe(expected);
  });
});
