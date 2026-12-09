'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(
  path.join(__dirname, '../src/routes/cds.js'),
  'utf8',
);

describe('CDS transporter list query', () => {
  test('orders by the explicit trip-count aggregate, not the ambiguous total_trips alias', () => {
    const start = source.indexOf("router.get('/transporters'");
    const end = source.indexOf("router.get('/transporters/:id'", start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);

    const route = source.slice(start, end);
    expect(route).toContain('COUNT(DISTINCT t.id)::int AS total_trips');
    expect(route).toContain(
      'ORDER BY containers_handled DESC, COUNT(DISTINCT t.id) DESC, tr.company_name ASC',
    );
    expect(route).not.toMatch(/ORDER BY[^;`]*\\btotal_trips\\b/i);
  });
});
