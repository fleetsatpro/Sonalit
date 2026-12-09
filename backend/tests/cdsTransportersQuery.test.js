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
    const sortClause = route.split('ORDER BY ')[1]?.split(' LIMIT ')[0] || null;
    expect(sortClause).not.toBeNull();
    expect(sortClause).not.toContain('total_trips');
    expect(sortClause).not.toBeNull();
    expect(sortClause[1]).not.toContain('total_trips');
  });
});
