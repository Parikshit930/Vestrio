-- ==============================================================================
-- VESTRIO Migration 0002: Identity, Profiles, Roles, Skills, and Portfolios
-- ==============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username is null or (username ~ '^[a-z0-9_]{3,32}$')),
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  headline text not null default '' check (char_length(headline) <= 180),
  bio text not null default '' check (char_length(bio) <= 2000),
  intent public.user_intent,
  experience_level public.experience_level,
  portfolio_url text check (portfolio_url is null or portfolio_url ~* '^https://'),
  github_url text check (github_url is null or github_url ~* '^https://(www\.)?github\.com/'),
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https://(www\.)?linkedin\.com/'),
  interests text[] not null default '{}'::text[] check (coalesce(array_length(interests, 1), 0) <= 20),
  preferred_industries text[] not null default '{}'::text[] check (coalesce(array_length(preferred_industries, 1), 0) <= 15),
  availability_hours_per_week smallint check (availability_hours_per_week is null or (availability_hours_per_week >= 1 and availability_hours_per_week <= 80)),
  preferred_timezone text not null default 'Asia/Kolkata' check (char_length(preferred_timezone) <= 64),
  work_arrangement public.work_arrangement,
  compensation_preference public.compensation_model,
  preferred_language text not null default 'en' check (char_length(preferred_language) <= 16),
  city_region text check (city_region is null or char_length(city_region) <= 100),
  visibility public.profile_visibility not null default 'members_only',
  onboarding_completed boolean not null default false,
  profile_completion_pct smallint not null default 0 check (profile_completion_pct >= 0 and profile_completion_pct <= 100),
  account_status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_profiles_username on public.profiles (username);
create index if not exists idx_profiles_visibility_status on public.profiles (visibility, account_status) where deleted_at is null;
create index if not exists idx_profiles_intent on public.profiles (intent) where deleted_at is null;
create index if not exists idx_profiles_search on public.profiles using gin (to_tsvector('english', coalesce(full_name,'') || ' ' || coalesce(headline,'') || ' ' || coalesce(bio,'')));
create index if not exists idx_profiles_industries on public.profiles using gin (preferred_industries);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Private user metadata (never exposed publicly)
create table if not exists public.profile_private (
  user_id uuid primary key references auth.users(id) on delete cascade,
  age_18_confirmed boolean not null default false,
  age_18_confirmed_at timestamptz,
  allow_direct_messages boolean not null default true,
  allow_connection_requests boolean not null default true,
  show_availability_publicly boolean not null default true,
  marketing_opt_in boolean not null default false,
  marketing_opt_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profile_private_updated_at on public.profile_private;
create trigger trg_profile_private_updated_at
  before update on public.profile_private
  for each row execute function public.set_updated_at();

-- Strictly server-managed RBAC role assignments
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users(id) on delete set null,
  granted_reason text not null default '' check (char_length(granted_reason) <= 500),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_active on public.user_roles (user_id) where revoked_at is null;

-- Normalized skills catalog (taxonomy — NOT dummy user data)
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique check (char_length(name) <= 64),
  category text not null check (char_length(category) <= 48),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_skills_category on public.skills (category) where is_active = true;

-- User skills mapping
create table if not exists public.user_skills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  proficiency smallint not null default 3 check (proficiency >= 1 and proficiency <= 5),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create index if not exists idx_user_skills_skill on public.user_skills (skill_id);

-- Builder portfolio entries
create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  project_url text check (project_url is null or project_url ~* '^https://'),
  repo_url text check (repo_url is null or repo_url ~* '^https://'),
  storage_path text check (storage_path is null or char_length(storage_path) <= 400),
  role_summary text not null default '' check (char_length(role_summary) <= 120),
  tags text[] not null default '{}'::text[] check (coalesce(array_length(tags, 1), 0) <= 12),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portfolios_user on public.portfolios (user_id);

drop trigger if exists trg_portfolios_updated_at on public.portfolios;
create trigger trg_portfolios_updated_at
  before update on public.portfolios
  for each row execute function public.set_updated_at();

-- Auto-provision profile + private row + notification prefs on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_avatar text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture',
    null
  );

  -- Restrict avatar URLs to HTTPS only
  if v_avatar is not null and v_avatar !~* '^https://' then
    v_avatar := null;
  end if;

  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, left(v_full_name, 120), left(v_avatar, 500))
  on conflict (id) do nothing;

  insert into public.profile_private (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_roles (user_id, role, granted_reason)
  values (new.id, 'user', 'default_signup')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Compute profile completion server-side
create or replace function public.recompute_profile_completion()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_score integer := 0;
begin
  if coalesce(trim(new.full_name), '') <> '' then v_score := v_score + 15; end if;
  if coalesce(trim(new.username), '') <> '' then v_score := v_score + 10; end if;
  if coalesce(trim(new.headline), '') <> '' then v_score := v_score + 15; end if;
  if coalesce(trim(new.bio), '') <> '' then v_score := v_score + 15; end if;
  if new.intent is not null then v_score := v_score + 10; end if;
  if new.experience_level is not null then v_score := v_score + 10; end if;
  if new.availability_hours_per_week is not null then v_score := v_score + 10; end if;
  if new.work_arrangement is not null then v_score := v_score + 5; end if;
  if new.compensation_preference is not null then v_score := v_score + 5; end if;
  if coalesce(array_length(new.preferred_industries, 1), 0) > 0 then v_score := v_score + 5; end if;
  new.profile_completion_pct := least(100, v_score);
  return new;
end;
$$;

drop trigger if exists trg_profiles_completion on public.profiles;
create trigger trg_profiles_completion
  before insert or update on public.profiles
  for each row execute function public.recompute_profile_completion();
