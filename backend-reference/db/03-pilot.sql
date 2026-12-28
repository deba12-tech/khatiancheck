BEGIN;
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
COMMIT;
