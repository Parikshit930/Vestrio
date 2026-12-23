# Database Schema & RLS Policies — Vestrio

All schema definitions live under `supabase/migrations/` and are version-controlled:

1. `20261223000001_core_extensions_enums_and_helpers.sql` — `pgcrypto`, `pg_trgm`, domain enums, `set_updated_at()`, `prevent_mutation()`.
2. `20261223000002_identity_profiles_and_roles.sql` — `profiles`, `profile_private`, `user_roles`, `skills`, `user_skills`, `portfolios`, `handle_new_user()`, `recompute_profile_completion()`.
3. `20261223000003_marketplace_startups_and_matching.sql` — `startups`, `startup_private_details`, `startup_positions`, `startup_members`, `applications`, `saved_startups`, `matches`.
4. `20261223000004_connections_messaging_and_workspaces.sql` — `user_blocks`, `connection_requests` (with symmetric unique index preventing duplicate active pairs), `workspaces`, `workspace_members`, `team_term_revisions`, `conversations`, `conversation_members`, `messages`, `message_attachments`, `milestones`, `tasks`, `task_comments`, `workspace_links`, `workspace_announcements`, `workspace_attachments`, `activity_events`, `notifications`, `notification_preferences`, plus Supabase Realtime publication.
5. `20261223000005_trust_safety_compliance_and_billing.sql` — `reports`, `moderation_actions`, `appeals`, `admin_audit_logs` (append-only), `policy_versions`, `consent_records` (append-only), `privacy_requests`, `account_deletion_requests`, `security_events`, `subscription_plans`, `user_subscriptions`, `feature_flags`.
6. `20261223000006_rls_policies_and_storage.sql` — `SECURITY DEFINER` helpers with `SET search_path = ''`, explicit RLS policies on every table, and private Supabase Storage buckets (`avatars`, `startup-logos`, `portfolios`, `message-attachments`, `workspace-docs`).

## Storage Security
All 5 buckets are created with `public = false`, strict file-size caps, and allowed MIME lists. Authenticated users may access only objects within their own `<user_id>/` prefix unless accessed through an authorized signed URL flow.

## Reference Seed (`supabase/seed.sql`)
Contains **zero dummy users and zero fake startups**. Seeds only:
- 40 standard skill taxonomy items
- Draft policy versions (`0.1.0-draft`)
- Initial feature flags (`enable_billing = false`, `enable_external_ai_matching = false`)
- Future-ready subscription plan definitions (`is_active = false`)
