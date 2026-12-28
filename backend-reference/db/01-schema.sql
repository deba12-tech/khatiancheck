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
