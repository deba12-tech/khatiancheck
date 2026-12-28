-- Fresh dedicated Supabase project only. Run once as a privileged project administrator.
-- The application never needs a Supabase service-role API key.
BEGIN;
CREATE SCHEMA khatiancheck;
REVOKE ALL ON SCHEMA khatiancheck FROM PUBLIC, anon, authenticated, service_role;
SET LOCAL search_path TO khatiancheck, pg_catalog;
CREATE ROLE khatian_app NOLOGIN;
ALTER ROLE khatian_app SET search_path TO khatiancheck, pg_catalog;
CREATE TABLE locations (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  district text NOT NULL, district_bn text NOT NULL,
  block text NOT NULL, block_bn text NOT NULL,
  mouza text NOT NULL, mouza_bn text NOT NULL,
  UNIQUE(district,block,mouza)
);
CREATE TABLE records (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  location_id integer NOT NULL REFERENCES locations(id),
  khatian text NOT NULL CHECK(length(khatian) BETWEEN 1 AND 25),
  recorded_on date NOT NULL,
  source text NOT NULL CHECK(source='fictional_seed'),
  UNIQUE(location_id,khatian)
);
CREATE TABLE plots (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  record_id integer NOT NULL REFERENCES records(id) ON DELETE CASCADE,
  dag text NOT NULL, plot_area numeric(14,4) NOT NULL CHECK(plot_area>0)
);
CREATE TABLE shares (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plot_id integer NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  owner_name text, owner_address text,
  share numeric(12,8) NOT NULL CHECK(share>=0),
  recorded_area numeric(14,4) NOT NULL CHECK(recorded_area>=0)
);
CREATE TABLE request_limits (
  key text NOT NULL, window_start bigint NOT NULL, count integer NOT NULL,
  PRIMARY KEY(key,window_start)
);
CREATE TABLE feedback (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message text NOT NULL CHECK(length(message) BETWEEN 5 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Completely fictional training records. All locality labels are demo labels.
INSERT INTO locations (district,district_bn,block,block_bn,mouza,mouza_bn) VALUES
('Darjeeling (Demo)','দার্জিলিং (নমুনা)','Matigara (Demo)','মাটিগাড়া (নমুনা)','Sample Mouza A','নমুনা মৌজা এ'),
('Jalpaiguri (Demo)','জলপাইগুড়ি (নমুনা)','Rajganj (Demo)','রাজগঞ্জ (নমুনা)','Sample Mouza B','নমুনা মৌজা বি');
INSERT INTO records (location_id,khatian,recorded_on,source) VALUES
(1,'101','2026-01-15','fictional_seed'),(1,'102','2026-01-15','fictional_seed'),(1,'103','2026-01-15','fictional_seed'),
(2,'201','2026-01-15','fictional_seed');
INSERT INTO plots(record_id,dag,plot_area) VALUES (1,'11',100),(1,'12',60),(2,'21',100),(2,'21',100),(3,'31',100),(4,'41',80);
INSERT INTO shares(plot_id,owner_name,owner_address,share,recorded_area) VALUES
(1,'Fictional A','Sample only',0.60,60),(1,'Fictional B','Sample only',0.40,40),(2,'Fictional A','Sample only',0.50,30),
(3,'Fictional C','Sample only',0.50,50),(4,'Fictional D','Sample only',0.25,25),
(5,'Fictional E','Sample only',0.80,80),(5,'Fictional F','Sample only',0.40,35),(6,'Fictional G','Sample only',1,80);


ALTER TABLE records DROP CONSTRAINT IF EXISTS records_source_check;
ALTER TABLE records ADD CONSTRAINT records_source_check CHECK(source IN ('fictional_seed','consented_record'));
ALTER TABLE records ADD COLUMN IF NOT EXISTS consent_confirmed boolean NOT NULL DEFAULT false;
ALTER TABLE records ADD COLUMN IF NOT EXISTS public_search boolean NOT NULL DEFAULT false;
ALTER TABLE records ADD COLUMN IF NOT EXISTS collected_on date;
ALTER TABLE records ADD COLUMN IF NOT EXISTS source_kind text;
UPDATE records SET public_search=true WHERE source='fictional_seed';
ALTER TABLE records DROP CONSTRAINT IF EXISTS records_real_data_consent;
ALTER TABLE records ADD CONSTRAINT records_real_data_consent CHECK (source='fictional_seed' OR
  (consent_confirmed AND collected_on IS NOT NULL AND source_kind IN ('manual_portal_copy','consented_document') AND source_kind IS NOT NULL));
CREATE TABLE IF NOT EXISTS map_layers (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 location_id integer NOT NULL REFERENCES locations(id),
 kind text NOT NULL CHECK(kind IN ('traced_plot','village_boundary')),
 dag text NOT NULL DEFAULT '',
 geometry jsonb NOT NULL,
 source_label text NOT NULL CHECK(length(source_label) BETWEEN 3 AND 250),
 attribution text NOT NULL CHECK(length(attribution) BETWEEN 3 AND 400),
 mapped_on date NOT NULL,
 public_map boolean NOT NULL DEFAULT false,
 UNIQUE(location_id,kind,dag),
 CHECK((kind='village_boundary' AND dag='') OR (kind='traced_plot' AND length(dag)>0))
);
ALTER TABLE records ADD COLUMN IF NOT EXISTS allow_plot_map boolean NOT NULL DEFAULT false;


-- Keep the schema off the Supabase Data API. The server-only login receives
-- only the data operations it needs, not DDL, role management or owner privileges.
GRANT USAGE ON SCHEMA khatiancheck TO khatian_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA khatiancheck TO khatian_app;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA khatiancheck TO khatian_app;
REVOKE ALL ON ALL TABLES IN SCHEMA khatiancheck FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA khatiancheck FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE khatiancheck.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.locations FOR ALL TO khatian_app USING (true) WITH CHECK (true);
ALTER TABLE khatiancheck.records ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.records FOR ALL TO khatian_app USING (true) WITH CHECK (true);
ALTER TABLE khatiancheck.plots ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.plots FOR ALL TO khatian_app USING (true) WITH CHECK (true);
ALTER TABLE khatiancheck.shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.shares FOR ALL TO khatian_app USING (true) WITH CHECK (true);
ALTER TABLE khatiancheck.request_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.request_limits FOR ALL TO khatian_app USING (true) WITH CHECK (true);
ALTER TABLE khatiancheck.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.feedback FOR ALL TO khatian_app USING (true) WITH CHECK (true);
ALTER TABLE khatiancheck.map_layers ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_backend_only ON khatiancheck.map_layers FOR ALL TO khatian_app USING (true) WITH CHECK (true);
COMMIT;
-- Set a unique generated password for khatian_app securely and enable LOGIN only when configuring the backend.
