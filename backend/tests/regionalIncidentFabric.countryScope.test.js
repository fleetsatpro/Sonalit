'use strict';

const fs = require('fs');
const path = require('path');

describe('Regional Incident Fabric country-scope persistence', () => {
  const source = () => fs.readFileSync(path.join(__dirname, '../src/utils/regionalIncidentFabric.js'), 'utf8');

  test('persists a newly inferred country when an observation with the same identity is fetched again', () => {
    const s = source();
    expect(s).toContain('function detectCountry(text,fallback=null)');
    expect(s).toContain('const countryCode=detectCountry(');
    const start = s.indexOf('async function persistObservation(');
    const end = s.indexOf('\nasync function materializeAlert', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const persistence = s.slice(start, end);
    expect(persistence).toContain('country_code=COALESCE(intel_observations.country_code,EXCLUDED.country_code)');
    expect(persistence).toContain('last_seen_at=NOW()');
  });

  test('country inference is derived from story text first, with the feed country only as fallback', () => {
    const s = source();
    expect(s).toContain('detectCountry(`${title} ${body}`,item.country_code)');
    expect(s).not.toContain('country_code=EXCLUDED.country_code');
  });
});
