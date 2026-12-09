'use strict';

const fs = require('fs');
const path = require('path');

describe('News Mesh country-scope persistence', () => {
  const source = () => fs.readFileSync(path.join(__dirname, '../src/utils/intelligenceNewsMesh.js'), 'utf8');

  test('repeated country-scoped discovery fills only a previously missing country code', () => {
    const s = source();
    const clauses = [...s.matchAll(/ON CONFLICT \(org_id,source_id,external_id\) DO UPDATE SET([\s\S]*?)RETURNING/g)];
    expect(clauses.length).toBeGreaterThanOrEqual(2);
    for (const match of clauses) {
      expect(match[1]).toContain('country_code=COALESCE(intel_observations.country_code,EXCLUDED.country_code)');
    }
  });

  test('country attribution records the local News Mesh query provenance', () => {
    const s = source();
    expect(s).toContain('country_code:task.code');
    expect(s).toContain("country_attribution:'local_news_mesh_scope'");
    expect(s).toContain('focus_country:task.code');
  });
});
