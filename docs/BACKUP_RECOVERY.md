# Backup & Disaster Recovery Plan — Vestrio

> **Honest Status:** Live production currently runs on **Supabase Free (`ap-south-1`)**, which does **not** include automated Point-in-Time Recovery (PITR) or guaranteed SLA backups. Before accepting high-value customer production data, upgrade to a backup-enabled tier or configure scheduled encrypted `pg_dump` exports.

## 1. Targets (Proposed)

| Environment | RPO (Max Data Loss) | RTO (Max Restore Time) |
| --- | --- | --- |
| Closed Beta (Supabase Free) | Manual export cadence (up to 24h–7d) | 2–4 hours (manual rebuild from migrations + dump) |
| Growth (Supabase Pro) | 24h daily snapshots (optional PITR add-on) | 30–60 minutes |
| Future GCP Cloud SQL (Production) | 5 minutes (PITR enabled) | 15–30 minutes |

## 2. Reproducible Recovery Steps

1. **Schema Rebuild:** Every table, enum, index, trigger, and RLS policy is version-controlled under `supabase/migrations/20261223000001..000010_*.sql`.
2. **Taxonomy Seed:** `supabase/seed.sql` restores reference skills, draft policy versions, feature flags, and planned tier definitions (zero fake user records).
3. **Database Export (manual encrypted backup on Free tier):**
   ```bash
   pg_dump --format=custom --no-owner --no-privileges "$SUPABASE_DB_URL" \
     | gpg --symmetric --cipher-algo AES256 -o "vestrio-$(date +%F).dump.gpg"
   ```
   *(Store encrypted archives inside restricted private storage — never commit dumps to Git.)*
4. **Quarterly Restore Drill Checklist:**
   - [ ] Restore encrypted dump into an isolated non-production database.
   - [ ] Verify row counts match source for `profiles`, `startups`, `applications`, `messages`, `workspaces`, `admin_audit_logs`.
   - [ ] Verify RLS is enabled on all 43 tables (`pg_tables.rowsecurity = true`).
   - [ ] Verify application smoke tests (`/api/v1/health`, `/home`, `/login`, `/startups`).
   - [ ] Destroy the temporary restore instance after recording drill duration and outcome.

## 3. Application & Secrets Recovery

- **Application code:** Reproducible from `https://github.com/Parikshit930/Vestrio.git` (`main`).
- **Cloudflare Workers deployment:** Automatic rollback via Cloudflare Dashboard → Workers (`vestrio`) → *Deployments* (immutable version history).
- **Secrets inventory (never stored in Git):** Keep encrypted recovery records in your password manager/secret vault for `SUPABASE_SERVICE_ROLE_KEY`, Google OAuth Client Secret, and optional SMTP / Upstash Redis keys.
