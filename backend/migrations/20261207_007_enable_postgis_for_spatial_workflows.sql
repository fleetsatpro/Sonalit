-- Enable PostGIS on the isolated Neon validation branch so spatial workers
-- can execute real geometry/geography operations instead of degrading.
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;
-- The db-migrate.js runner records this migration after its transaction commits.
