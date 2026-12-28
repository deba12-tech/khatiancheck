CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('maps','ocr','checker','search','accessibility','other')),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 10 AND 1000),
  email TEXT,
  lang TEXT NOT NULL CHECK(lang IN ('en','bn')),
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved'))
);
--> statement-breakpoint
CREATE INDEX reports_created ON reports(created_at DESC);
--> statement-breakpoint
CREATE TABLE rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK(count >= 1),
  expires_at INTEGER NOT NULL
);
