'use strict';

const { normalizeEmailSeverity } = require('../src/services/email/email.service');

describe('email severity normalization', () => {
  test.each([
    ['critical', 'critical'],
    ['high', 'high'],
    ['normal', 'normal'],
    ['low', 'low'],
    ['medium', 'normal'],
    ['unknown', 'normal'],
    ['', 'normal'],
    [null, 'normal'],
    [undefined, 'normal'],
  ])('maps %p to a schema-supported severity', (input, expected) => {
    expect(normalizeEmailSeverity(input)).toBe(expected);
  });

  test('normalizes case and surrounding whitespace', () => {
    expect(normalizeEmailSeverity('  MEDIUM  ')).toBe('normal');
    expect(normalizeEmailSeverity('  CRITICAL  ')).toBe('critical');
  });
});
