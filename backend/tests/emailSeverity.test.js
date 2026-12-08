const { normalizeEmailSeverity } = require('../src/services/email/email.service');

describe('email severity normalization', () => {
  test.each([
    ['critical', 'critical'],
    ['high', 'high'],
    ['medium', 'normal'],
    ['low', 'low'],
    ['MEDIUM', 'normal'],
    [null, 'normal'],
    ['unknown', 'normal'],
  ])('maps %s to a schema-valid notification severity', (input, expected) => {
    expect(normalizeEmailSeverity(input)).toBe(expected);
    expect(['critical', 'high', 'normal', 'low']).toContain(normalizeEmailSeverity(input));
  });
});
