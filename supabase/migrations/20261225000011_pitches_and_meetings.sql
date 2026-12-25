-- ==============================================================================
-- VESTRIO Migration 0011: Pitching Centre & Meetings (RLS-Enforced)
-- Zero recursion: helper functions use SECURITY DEFINER + search_path = ''
-- and are revoked from PUBLIC/anon. Public catalog policies split TO anon.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. PITCHES
-- ------------------------------------------------------------------------------
create table if not exists public.pitches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid references public.startups(id) on delete set null,
  startup_name text not null check (char_length(startup_name) between 2 and 120),
  title text not null check (char_length(title) between 3 and 160),
  one_liner text not null check (char_length(one_liner) between 8 and 240),
  problem text not null default '' check (char_length(problem) <= 3000),
  solution text not null default '' check (char_length(solution) <= 3000),
  market_opportunity text not null default '' check (char_length(market_opportunity) <= 2000),
  business_model text not null default '' check (char_length(business_model) <= 2000),
  traction text not null default '' check (char_length(traction) <= 1500),
  help_needed text not null default '' check (char_length(help_needed) <= 1500),
  industry text not null default 'Technology' check (char_length(industry) between 2 and 64),
  stage text not null default 'idea' check (stage in ('idea', 'research', 'validation', 'prototype', 'mvp', 'beta', 'early_traction', 'launched', 'growth')),
  pitch_type text not null default 'public_showcase' check (pitch_type in ('public_showcase', 'community_pitch', 'private_invite', 'live_session')),
  deck_url text check (deck_url is null or (char_length(deck_url) <= 500 and deck_url ~* '^https://')),
  video_url text check (video_url is null or (char_length(video_url) <= 500 and video_url ~* '^https://')),
  scheduled_at timestamptz,
  duration_minutes smallint not null default 30 check (duration_minutes between 5 and 240),
  visibility text not null default 'public' check (visibility in ('public', 'members_only', 'private')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_pitches_owner on public.pitches (owner_id) where deleted_at is null;
create index if not exists idx_pitches_discovery on public.pitches (status, visibility, stage, industry, scheduled_at) where deleted_at is null;
create index if not exists idx_pitches_search on public.pitches using gin (to_tsvector('english', coalesce(startup_name,'') || ' ' || coalesce(title,'') || ' ' || coalesce(one_liner,'') || ' ' || coalesce(industry,'')));

drop trigger if exists trg_pitches_updated_at on public.pitches;
create trigger trg_pitches_updated_at
  before update on public.pitches
  for each row execute function public.set_updated_at();

alter table public.pitches enable row level security;

drop policy if exists "pitches_select_anon" on public.pitches;
create policy "pitches_select_anon"
  on public.pitches for select
  to anon
  using (status = 'published' and visibility = 'public' and deleted_at is null);

drop policy if exists "pitches_select_auth" on public.pitches;
create policy "pitches_select_auth"
  on public.pitches for select
  to authenticated
  using (
    deleted_at is null and (
      owner_id = auth.uid()
      or (status = 'published' and visibility in ('public', 'members_only'))
    )
  );

drop policy if exists "pitches_insert_owner" on public.pitches;
create policy "pitches_insert_owner"
  on public.pitches for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "pitches_update_owner" on public.pitches;
create policy "pitches_update_owner"
  on public.pitches for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "pitches_delete_owner" on public.pitches;
create policy "pitches_delete_owner"
  on public.pitches for delete
  to authenticated
  using (owner_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 2. PITCH INTERESTS / SAVED PITCHES
-- ------------------------------------------------------------------------------
create table if not exists public.pitch_interests (
  pitch_id uuid not null references public.pitches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (pitch_id, user_id)
);

create index if not exists idx_pitch_interests_user on public.pitch_interests (user_id, created_at desc);

alter table public.pitch_interests enable row level security;

drop policy if exists "pitch_interests_select" on public.pitch_interests;
create policy "pitch_interests_select"
  on public.pitch_interests for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = auth.uid())
  );

drop policy if exists "pitch_interests_insert" on public.pitch_interests;
create policy "pitch_interests_insert"
  on public.pitch_interests for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "pitch_interests_delete" on public.pitch_interests;
create policy "pitch_interests_delete"
  on public.pitch_interests for delete
  to authenticated
  using (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 3. MEETINGS & PARTICIPANTS (PRIVATE BY DEFAULT — NEVER PUBLIC)
-- ------------------------------------------------------------------------------
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid references public.startups(id) on delete set null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  pitch_id uuid references public.pitches(id) on delete set null,
  title text not null check (char_length(title) between 3 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  agenda text not null default '' check (char_length(agenda) <= 3000),
  meeting_type text not null default 'team' check (meeting_type in ('team', 'pitch', 'co_founder', 'interview')),
  provider text not null default 'external_link' check (provider in ('google_meet', 'zoom', 'jitsi', 'teams', 'external_link')),
  meeting_url text check (meeting_url is null or (char_length(meeting_url) <= 500 and meeting_url ~* '^https://')),
  scheduled_at timestamptz not null,
  duration_minutes smallint not null default 30 check (duration_minutes between 5 and 480),
  timezone text not null default 'Asia/Kolkata' check (char_length(timezone) <= 64),
  capacity smallint check (capacity is null or capacity between 1 and 500),
  status text not null default 'scheduled' check (status in ('scheduled', 'rescheduled', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_meetings_host on public.meetings (host_id, scheduled_at desc);
create index if not exists idx_meetings_workspace on public.meetings (workspace_id, scheduled_at desc) where workspace_id is not null;
create index if not exists idx_meetings_scheduled on public.meetings (status, scheduled_at);

drop trigger if exists trg_meetings_updated_at on public.meetings;
create trigger trg_meetings_updated_at
  before update on public.meetings
  for each row execute function public.set_updated_at();

create table if not exists public.meeting_participants (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rsvp_status text not null default 'invited' check (rsvp_status in ('invited', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);

create index if not exists idx_meeting_participants_user on public.meeting_participants (user_id, rsvp_status);

drop trigger if exists trg_meeting_participants_updated_at on public.meeting_participants;
create trigger trg_meeting_participants_updated_at
  before update on public.meeting_participants
  for each row execute function public.set_updated_at();

-- SECURITY DEFINER helpers (zero recursive RLS)
create or replace function public.is_meeting_host(p_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.meetings m
    where m.id = p_meeting_id and m.host_id = auth.uid()
  );
$$;

create or replace function public.is_meeting_participant(p_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.meeting_participants mp
    where mp.meeting_id = p_meeting_id and mp.user_id = auth.uid()
  );
$$;

revoke all on function public.is_meeting_host(uuid) from public, anon;
revoke all on function public.is_meeting_participant(uuid) from public, anon;
grant execute on function public.is_meeting_host(uuid) to authenticated;
grant execute on function public.is_meeting_participant(uuid) to authenticated;

alter table public.meetings enable row level security;
alter table public.meeting_participants enable row level security;

drop policy if exists "meetings_select_auth" on public.meetings;
create policy "meetings_select_auth"
  on public.meetings for select
  to authenticated
  using (
    host_id = auth.uid()
    or public.is_meeting_participant(id)
    or (workspace_id is not null and public.is_workspace_member(workspace_id))
  );

drop policy if exists "meetings_insert_host" on public.meetings;
create policy "meetings_insert_host"
  on public.meetings for insert
  to authenticated
  with check (host_id = auth.uid());

drop policy if exists "meetings_update_host" on public.meetings;
create policy "meetings_update_host"
  on public.meetings for update
  to authenticated
  using (host_id = auth.uid())
  with check (host_id = auth.uid());

drop policy if exists "meetings_delete_host" on public.meetings;
create policy "meetings_delete_host"
  on public.meetings for delete
  to authenticated
  using (host_id = auth.uid());

drop policy if exists "meeting_participants_select" on public.meeting_participants;
create policy "meeting_participants_select"
  on public.meeting_participants for select
  to authenticated
  using (user_id = auth.uid() or public.is_meeting_host(meeting_id));

drop policy if exists "meeting_participants_insert_host" on public.meeting_participants;
create policy "meeting_participants_insert_host"
  on public.meeting_participants for insert
  to authenticated
  with check (public.is_meeting_host(meeting_id));

drop policy if exists "meeting_participants_update_self_or_host" on public.meeting_participants;
create policy "meeting_participants_update_self_or_host"
  on public.meeting_participants for update
  to authenticated
  using (user_id = auth.uid() or public.is_meeting_host(meeting_id))
  with check (user_id = auth.uid() or public.is_meeting_host(meeting_id));

drop policy if exists "meeting_participants_delete_self_or_host" on public.meeting_participants;
create policy "meeting_participants_delete_self_or_host"
  on public.meeting_participants for delete
  to authenticated
  using (user_id = auth.uid() or public.is_meeting_host(meeting_id));
