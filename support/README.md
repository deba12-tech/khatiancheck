# KhatianCheck Support

A privacy-minimized, bilingual public-beta issue reporting service. The Site starts private. When prepared for public launch, the main and support Sites must be switched to public together. The support form requires no account once public; the inbox always requires the authorized ChatGPT identity.

Database: hosted D1 binding DB. Required secrets: ADMIN_EMAIL, RATE_LIMIT_SECRET; PUBLIC_ORIGIN is the expected support site URL. No secrets in source. Reports are cleaned up after 90 days on support/admin activity. The optional email is private. Never collect land-record documents or identity information.

Build: `bash scripts/build.sh`, `node scripts/validate-artifact.mjs`. Tests: `node --test tests/support.test.mjs`.
