const mocks = [
  ['../src/utils/aiClient', {}],
  ['../src/utils/intelligenceTranslation', { translateItems: jest.fn() }],
  ['../src/utils/intelligenceTriage', { independentSourceKey: jest.fn() }],
  ['../src/utils/intelligencePublicationEditorialBoard', { runPublicationEditorialBoard: jest.fn(), AGENT_ROLES: [] }],
  ['../src/config/database', { query: jest.fn(), globalQuery: jest.fn() }],
  ['../src/utils/orgScopedDb', { withOrg: jest.fn() }],
  ['../src/utils/tenantContext', { runWithOrgContext: jest.fn() }],
  ['../src/utils/logger', { error: jest.fn(), warn: jest.fn(), info: jest.fn() }],
  ['../src/utils/intelligencePublicationBuilder', { buildEvidencePublication: jest.fn() }],
  ['../src/utils/publicationRecoveryMetadata', { publicationRecoveryMetadata: jest.fn() }],
  ['../src/utils/intelligenceIncidentResearch', { researchPublicationIncidents: jest.fn() }],
  ['../src/utils/publicationQuality', {
    auditPublicationContent: jest.fn(),
    assessPublicationQuality: jest.fn(),
    isAggregatorDomain: jest.fn(),
    normalizeDomain: jest.fn(),
    sourceIsSubstantive: jest.fn(),
    isRepetitiveTemplateText: jest.fn(),
  }],
  ['../src/services/intelligencePublicationPdfProfessional', { PDF_RENDERER_VERSION: 'test' }],
];
for (const [modulePath, factory] of mocks) jest.doMock(modulePath, () => factory);

const { publicationWindow } = require('../src/utils/intelligenceAgents');

describe('intelligence publication windows', () => {
  test('calculates the previous completed week instead of reassigning a const', () => {
    const result = publicationWindow(new Date('2026-12-10T12:00:00.000Z'), 'weekly', 'UTC');
    expect(result.start.toISOString()).toBe('2026-11-30T00:00:00.000Z');
    expect(result.end.toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(result.timezone).toBe('UTC');
  });

  test('keeps daily and monthly period boundaries correct', () => {
    const now = new Date('2026-12-10T12:00:00.000Z');
    const daily = publicationWindow(now, 'daily', 'UTC');
    const monthly = publicationWindow(now, 'monthly', 'UTC');
    expect(daily.start.toISOString()).toBe('2026-12-09T00:00:00.000Z');
    expect(daily.end.toISOString()).toBe('2026-12-10T00:00:00.000Z');
    expect(monthly.start.toISOString()).toBe('2026-11-01T00:00:00.000Z');
    expect(monthly.end.toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});
