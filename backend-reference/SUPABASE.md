# Optional Supabase database

You do **not** need Supabase to use the statewide village explorer or manual arithmetic checker. The free-standing static dataset is read-only and loaded one block at a time. Supabase becomes useful once you are ready to host the full service and maintain authorised records.

KhatianCheck uses server-side PostgreSQL connections, not the browser-facing Supabase API. No citizen login is required and no API key is embedded in the front end.

1. Create a separate Supabase project owned by you. Verify the selected plan and any costs before provisioning; no paid service was authorised or created by this project.
2. In your project's SQL Editor, run `supabase/bootstrap.sql` **once on a fresh project**. It creates the isolated `khatiancheck` schema, fictional demo rows, a restricted `khatian_app` login role initially set to NOLOGIN, and RLS policies for that backend role only. It intentionally does not expose tables to Supabase's anon/authenticated/service-role API users.
3. Disable the Data API for this dedicated project if unused, or ensure `khatiancheck` is not in exposed schemas. Enable SSL enforcement. See Supabase's [securing your API guidance](https://supabase.com/docs/guides/api/securing-your-api), [database connections](https://supabase.com/docs/guides/database/connecting-to-postgres), and [SSL enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement).
4. Generate a strong unique password for the restricted role in your password manager. Set that password for `khatian_app` and enable LOGIN using your trusted database management interface. A psql administrator can use `\password khatian_app`, followed by `ALTER ROLE khatian_app LOGIN;`. Do not send your password, project keys or complete connection URL in chat or commit them.
5. In Supabase Connect, copy the direct database endpoint if your server supports IPv6, or the shared **Session pooler** endpoint for IPv4. Use the dedicated role's credentials rather than the privileged postgres account. For a shared pooler, the user is usually `khatian_app.<project-ref>`; take the actual host/port from the dashboard. For a direct connection, use `khatian_app`. URL-encode credentials if required.
6. Download the database CA certificate per [Supabase psql instructions](https://supabase.com/docs/guides/database/psql). Encode its PEM bytes into base64, then put the result in the private `.env` value `DATABASE_SSL_CA_B64`. Use verified TLS. Do not add `sslmode` or SSL certificate parameters to the URL, because the application configures its verified CA explicitly.
7. Create your server's `.env` using `.env.example`: set `DATABASE_URL` to the restricted role URL, `DATABASE_SSL_CA_B64` as above, unique admin password, a strong rate-limit secret and your domain. Start the Python OCR + Next.js + Caddy stack:

   ```sh
   docker compose -f compose.supabase.yaml up --build
   ```

8. Verify the application with fictional khatian 101 (see README), authenticate to /admin, confirm private records are not public, and confirm Data API access to the private schema is denied. Verify certificate trust with the real database endpoint before importing any authorised real data.

No Supabase project has been connected yet. The optional schema and connection configuration are supplied but live account provisioning/configuration and deployment must still be performed on your chosen account and server. The managed database does not itself supply land records or run the Python OCR service.
