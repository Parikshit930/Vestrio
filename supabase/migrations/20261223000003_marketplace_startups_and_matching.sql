-- ==============================================================================
-- VESTRIO Migration 0003: Startups, Private Details, Positions, Applications, Matches
-- ==============================================================================

-- Public summary table (confidential fields live in startup_private_details)
create table if not exists public.startups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  name text not null check (char_length(name) between 2 and 100),
  logo_url text check (logo_url is null or char_length(logo_url) <= 500),
  one_line_idea text not null check (char_length(one_line_idea) between 10 and 220),
  industry text not null check (char_length(industry) between 2 and 64),
  product_category text not null default '' check (char_length(product_category) <= 64),
  stage public.startup_stage not null default 'idea',
  required_skills text[] not null default '{}'::text[] check (coalesce(array_length(required_skills, 1), 0) <= 25),
  expected_hours_per_week smallint check (expected_hours_per_week is null or (expected_hours_per_week >= 1 and expected_hours_per_week <= 80)),
  work_arrangement public.work_arrangement not null default 'remote',
  location_text text check (location_text is null or char_length(location_text) <= 100),
  timezone text not null default 'Asia/Kolkata' check (char_length(timezone) <= 64),
  compensation_model public.compensation_model not null default 'equity',
  visibility public.startup_visibility not null default 'private',
  is_details_public boolean not null default false,
  status public.startup_status not null default 'draft',
  views_count integer not null default 0 check (views_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_startups_owner on public.startups (owner_id);
create index if not exists idx_startups_discovery on public.startups (status, visibility, stage, industry) where deleted_at is null;
create index if not exists idx_startups_skills on public.startups using gin (required_skills);
create index if not exists idx_startups_search on public.startups using gin (to_tsvector('english', coalesce(name,'') || ' ' || coalesce(one_line_idea,'') || ' ' || coalesce(industry,'') || ' ' || coalesce(product_category,'')));

drop trigger if exists trg_startups_updated_at on public.startups;
create trigger trg_startups_updated_at
  before update on public.startups
  for each row execute function public.set_updated_at();

-- Confidential startup details (NOT publicly readable unless founder explicitly opts in)
create table if not exists public.startup_private_details (
  startup_id uuid primary key references public.startups(id) on delete cascade,
  problem_statement text not null default '' check (char_length(problem_statement) <= 4000),
  proposed_solution text not null default '' check (char_length(proposed_solution) <= 4000),
  target_audience text not null default '' check (char_length(target_audience) <= 1500),
  long_term_vision text not null default '' check (char_length(long_term_vision) <= 3000),
  application_requirements text not null default '' check (char_length(application_requirements) <= 2000),
  confidential_notes text not null default '' check (char_length(confidential_notes) <= 4000),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_startup_private_updated_at on public.startup_private_details;
create trigger trg_startup_private_updated_at
  before update on public.startup_private_details
  for each row execute function public.set_updated_at();

-- Open positions for each startup
create table if not exists public.startup_positions (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  role_type text not null check (char_length(role_type) <= 64),
  required_skills text[] not null default '{}'::text[] check (coalesce(array_length(required_skills, 1), 0) <= 20),
  experience_level public.experience_level not null default 'intermediate',
  openings_count smallint not null default 1 check (openings_count >= 1 and openings_count <= 50),
  filled_count smallint not null default 0 check (filled_count >= 0 and filled_count <= openings_count),
  expected_hours_per_week smallint check (expected_hours_per_week is null or (expected_hours_per_week >= 1 and expected_hours_per_week <= 80)),
  compensation_model public.compensation_model not null default 'equity',
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_startup_positions_startup on public.startup_positions (startup_id) where is_open = true;

drop trigger if exists trg_startup_positions_updated_at on public.startup_positions;
create trigger trg_startup_positions_updated_at
  before update on public.startup_positions
  for each row execute function public.set_updated_at();

-- Startup team members (agreed terms are version-locked separately)
create table if not exists public.startup_members (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null default 'Member' check (char_length(role_title) <= 80),
  is_owner boolean not null default false,
  agreed_compensation_model public.compensation_model not null default 'undecided',
  agreed_terms_summary text not null default '' check (char_length(agreed_terms_summary) <= 1000),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  unique (startup_id, user_id)
);

create index if not exists idx_startup_members_user on public.startup_members (user_id) where left_at is null;

-- Applications submitted by builders
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  position_id uuid references public.startup_positions(id) on delete set null,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  pitch text not null check (char_length(pitch) between 10 and 2500),
  relevant_url text check (relevant_url is null or relevant_url ~* '^https://'),
  availability_hours_per_week smallint check (availability_hours_per_week is null or (availability_hours_per_week >= 1 and availability_hours_per_week <= 80)),
  status public.application_status not null default 'pending',
  founder_note text not null default '' check (char_length(founder_note) <= 1000),
  decided_at timestamptz,
  decided_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (startup_id, position_id, applicant_id)
);

create index if not exists idx_applications_applicant on public.applications (applicant_id);
create index if not exists idx_applications_startup_status on public.applications (startup_id, status);

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- Saved/bookmarked startups
create table if not exists public.saved_startups (
  user_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid not null references public.startups(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, startup_id)
);

-- Explainable deterministic matches (cached outputs, recomputed cleanly on demand)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  builder_id uuid not null references public.profiles(id) on delete cascade,
  algorithm_version text not null default 'deterministic-v1',
  score numeric(5,2) not null check (score >= 0 and score <= 100),
  skill_score numeric(5,2) not null check (skill_score >= 0 and skill_score <= 100),
  availability_score numeric(5,2) not null check (availability_score >= 0 and availability_score <= 100),
  interest_score numeric(5,2) not null check (interest_score >= 0 and interest_score <= 100),
  arrangement_score numeric(5,2) not null check (arrangement_score >= 0 and arrangement_score <= 100),
  compensation_score numeric(5,2) not null check (compensation_score >= 0 and compensation_score <= 100),
  matching_skills text[] not null default '{}'::text[],
  missing_skills text[] not null default '{}'::text[],
  reasons jsonb not null default '[]'::jsonb,
  computed_at timestamptz not null default now(),
  unique (startup_id, builder_id, algorithm_version)
);

create index if not exists idx_matches_startup_score on public.matches (startup_id, score desc);
create index if not exists idx_matches_builder_score on public.matches (builder_id, score desc);
