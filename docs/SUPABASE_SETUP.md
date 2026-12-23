# Supabase Setup Guide (Mumbai / ap-south-1)

1. Create a new project in the Supabase Dashboard.
2. Select region **South Asia (Mumbai) — `ap-south-1`**.
3. Confirm in Supabase documentation/billing where auth logs, storage backups, and edge telemetry are stored before making any strict residency claim.
4. Run all migrations in `supabase/migrations/` in exact timestamp order using the Supabase CLI or SQL Editor:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```
5. Apply the system reference seed (`supabase/seed.sql`) — contains zero fake users or startups.
6. Copy **Project URL**, **Anon/Publishable Key**, and **Service Role Key** into `.env.local` (never commit `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only!)
7. Verify **Realtime** is enabled for `public.messages` and `public.notifications` (handled in Migration 0004).
8. Verify **MFA (TOTP)** is enabled in Authentication > Multi-Factor Auth for privileged admin accounts.
9. To promote your first Super Admin (trusted server-side SQL only — never via frontend):
   ```sql
   insert into public.user_roles (user_id, role, granted_reason)
   values ('YOUR_AUTH_USER_UUID', 'super_admin', 'initial_founder_bootstrap');
   ```
