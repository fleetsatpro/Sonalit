-- Enable PostGIS on the isolated Neon validation branch so spatial workers
-- can execute real geometry/geography operations instead of degrading.
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;
INSERT INTO public.schema_migrations(filename)
VALUES ('20261207_007_enable_postgis_for_spatial_workflows.sql')
ON CONFLICT(filename) DO NOTHING;
