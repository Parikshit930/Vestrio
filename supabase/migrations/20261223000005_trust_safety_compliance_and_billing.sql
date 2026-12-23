-- ==============================================================================
-- VESTRIO Migration 0005: Trust & Safety, Admin Audit, Compliance, Feature Flags
-- Covers IT Rules 2021/2026, DPDP Act 2023/Rules 2025, CERT-In Directions 2022
-- ==============================================================================

-- Reports (user, startup, message, unlawful content)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'startup', 'message', 'workspace', 'other')),
  target_id uuid,
  category public.report_category not null,
  description text not null check (char_length(description) between 10 and 3000),
  evidence_note text not null default '' check (char_length(evidence_note) <= 1000),
  status public.report_status not null default 'open',
  assigned_to uuid references auth.users(id) on delete set null,
  response_due_at timestamptz,
  resolution_note text not null default '' check (char_length(resolution_note) <= 2000),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_status_due on public.reports (status, response_due_at);
create index if not exists idx_reports_reporter on public.reports (reporter_id);

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Moderation actions
create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  target_user_id uuid references public.profiles(id) on delete set null,
  target_startup_id uuid references public.startups(id) on delete set null,
  action_type text not null check (action_type in (
    'warn', 'suspend_user', 'ban_user', 'restore_user',
    'remove_startup', 'restore_startup', 'dismiss_report', 'escalate'
  )),
  reason text not null check (char_length(reason) between 5 and 2000),
  evidence_preserved boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_moderation_actions_target_user on public.moderation_actions (target_user_id);

-- Appeals against moderation decisions
create table if not exists public.appeals (
  id uuid primary key default gen_random_uuid(),
  moderation_action_id uuid references public.moderation_actions(id) on delete set null,
  appellant_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 10 and 2500),
  status public.appeal_status not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text not null default '' check (char_length(review_note) <= 2000),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_appeals_updated_at on public.appeals;
create trigger trg_appeals_updated_at
  before update on public.appeals
  for each row execute function public.set_updated_at();

-- Append-only Admin Audit Logs (tamper-evident)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (char_length(actor_role) <= 32),
  action text not null check (char_length(action) <= 120),
  resource_type text not null check (char_length(resource_type) <= 64),
  resource_id text check (resource_id is null or char_length(resource_id) <= 128),
  reason text not null default '' check (char_length(reason) <= 1000),
  ip_hash text check (ip_hash is null or char_length(ip_hash) <= 128),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs (created_at desc);
create index if not exists idx_admin_audit_logs_actor on public.admin_audit_logs (actor_id, created_at desc);

drop trigger if exists trg_admin_audit_immutable_u on public.admin_audit_logs;
create trigger trg_admin_audit_immutable_u
  before update or delete on public.admin_audit_logs
  for each row execute function public.prevent_mutation();

-- Policy versions & Consent records (DPDP readiness)
create table if not exists public.policy_versions (
  id uuid primary key default gen_random_uuid(),
  policy_type text not null check (policy_type in ('privacy_policy', 'terms_of_service', 'community_guidelines', 'cookie_notice', 'marketing_consent')),
  version text not null check (char_length(version) <= 32),
  title text not null check (char_length(title) <= 140),
  summary text not null default '' check (char_length(summary) <= 1000),
  effective_from timestamptz not null,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique (policy_type, version)
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  policy_version_id uuid not null references public.policy_versions(id) on delete restrict,
  purpose text not null check (char_length(purpose) <= 80),
  granted boolean not null,
  source text not null default 'web' check (char_length(source) <= 40),
  created_at timestamptz not null default now()
);

create index if not exists idx_consent_records_user on public.consent_records (user_id, created_at desc);

drop trigger if exists trg_consent_immutable on public.consent_records;
create trigger trg_consent_immutable
  before update or delete on public.consent_records
  for each row execute function public.prevent_mutation();

-- Privacy & Grievance requests (configurable legal deadlines)
create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_type public.privacy_request_type not null,
  description text not null default '' check (char_length(description) <= 3000),
  status public.privacy_request_status not null default 'submitted',
  ack_due_at timestamptz,
  resolution_due_at timestamptz,
  handled_by uuid references auth.users(id) on delete set null,
  resolution_note text not null default '' check (char_length(resolution_note) <= 2000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_privacy_requests_user on public.privacy_requests (user_id, created_at desc);
create index if not exists idx_privacy_requests_due on public.privacy_requests (status, resolution_due_at);

drop trigger if exists trg_privacy_requests_updated_at on public.privacy_requests;
create trigger trg_privacy_requests_updated_at
  before update on public.privacy_requests
  for each row execute function public.set_updated_at();

-- Account deletion requests (grace period + auditable fulfillment)
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'cancelled', 'processing', 'completed')),
  scheduled_purge_at timestamptz not null,
  requested_at timestamptz not null default now(),
  cancelled_at timestamptz,
  completed_at timestamptz
);

-- Security events (CERT-In 180-day minimum / DPDP Rule 6 365-day readiness)
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (char_length(event_type) <= 80),
  severity text not null default 'info' check (severity in ('info', 'low', 'medium', 'high', 'critical')),
  ip_hash text check (ip_hash is null or char_length(ip_hash) <= 128),
  user_agent_summary text check (user_agent_summary is null or char_length(user_agent_summary) <= 200),
  details jsonb not null default '{}'::jsonb,
  retain_until timestamptz not null default (now() + interval '365 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_security_events_created on public.security_events (created_at desc);
create index if not exists idx_security_events_severity on public.security_events (severity, created_at desc);

-- Future-ready subscription plans (payments intentionally disabled in v1)
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]{2,40}$'),
  name text not null check (char_length(name) <= 80),
  description text not null default '' check (char_length(description) <= 500),
  monthly_price_inr_paise integer check (monthly_price_inr_paise is null or monthly_price_inr_paise >= 0),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  is_public boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  status text not null default 'inactive' check (status in ('inactive', 'trialing', 'active', 'past_due', 'cancelled')),
  provider text check (provider is null or char_length(provider) <= 40),
  provider_subscription_id text check (provider_subscription_id is null or char_length(provider_subscription_id) <= 120),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Feature flags
create table if not exists public.feature_flags (
  key text primary key check (key ~ '^[a-z0-9_]{2,64}$'),
  description text not null default '' check (char_length(description) <= 500),
  enabled boolean not null default false,
  rollout_pct smallint not null default 0 check (rollout_pct >= 0 and rollout_pct <= 100),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
