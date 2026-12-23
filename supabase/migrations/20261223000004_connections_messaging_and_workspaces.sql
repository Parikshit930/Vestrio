-- ==============================================================================
-- VESTRIO Migration 0004: Connections, Realtime Messaging, Workspaces & Tasks
-- ==============================================================================

-- Blocking table (checked server-side and in RLS for connections & messaging)
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocked on public.user_blocks (blocked_id);

-- Connection requests & invitations
create table if not exists public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  startup_id uuid references public.startups(id) on delete set null,
  request_type text not null default 'connection' check (request_type in ('connection', 'startup_invite')),
  message text not null default '' check (char_length(message) <= 1000),
  status public.connection_status not null default 'pending',
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> recipient_id)
);

-- Prevent duplicate active requests in either direction for the same pair
create unique index if not exists idx_unique_active_connection_pair
  on public.connection_requests (
    least(requester_id, recipient_id),
    greatest(requester_id, recipient_id)
  )
  where status in ('pending', 'accepted');

create index if not exists idx_connection_requests_recipient on public.connection_requests (recipient_id, status);
create index if not exists idx_connection_requests_requester on public.connection_requests (requester_id, status);

drop trigger if exists trg_connection_requests_updated_at on public.connection_requests;
create trigger trg_connection_requests_updated_at
  before update on public.connection_requests
  for each row execute function public.set_updated_at();

-- Workspaces (dedicated collaboration hub per startup team)
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid unique references public.startups(id) on delete set null,
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  meeting_url text check (meeting_url is null or meeting_url ~* '^https://'),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index if not exists idx_workspaces_owner on public.workspaces (owner_id);

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

-- Workspace membership & permissions
create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.workspace_role not null default 'member',
  title text not null default '' check (char_length(title) <= 80),
  joined_at timestamptz not null default now(),
  invited_by uuid references public.profiles(id) on delete set null,
  primary key (workspace_id, user_id)
);

create index if not exists idx_workspace_members_user on public.workspace_members (user_id);

-- Immutable record of agreed compensation / equity terms (prevents silent edits)
create table if not exists public.team_term_revisions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member_user_id uuid not null references public.profiles(id) on delete cascade,
  proposed_by uuid not null references public.profiles(id) on delete restrict,
  compensation_model public.compensation_model not null,
  terms_summary text not null check (char_length(terms_summary) between 5 and 2000),
  acknowledged_by_member_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_team_term_revisions_workspace on public.team_term_revisions (workspace_id, member_user_id);

drop trigger if exists trg_team_term_revisions_no_delete on public.team_term_revisions;
create trigger trg_team_term_revisions_no_delete
  before delete on public.team_term_revisions
  for each row execute function public.prevent_mutation();

-- Conversations (1:1 direct or team_group linked to workspace)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type public.conversation_type not null,
  title text check (title is null or char_length(title) <= 120),
  workspace_id uuid unique references public.workspaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz,
  is_muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists idx_conversation_members_user on public.conversation_members (user_id);

-- Private messages (realtime-enabled)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  is_edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at desc);
create index if not exists idx_messages_search on public.messages using gin (to_tsvector('english', body)) where deleted_at is null;

drop trigger if exists trg_messages_updated_at on public.messages;
create trigger trg_messages_updated_at
  before update on public.messages
  for each row execute function public.set_updated_at();

create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null check (char_length(storage_path) <= 400),
  file_name text not null check (char_length(file_name) <= 180),
  mime_type text not null check (char_length(mime_type) <= 120),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  sha256_hash text check (sha256_hash is null or char_length(sha256_hash) = 64),
  scan_status text not null default 'quarantined' check (scan_status in ('quarantined', 'clean', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_message_attachments_msg on public.message_attachments (message_id);

-- Milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 140),
  description text not null default '' check (char_length(description) <= 2000),
  due_date date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_milestones_workspace on public.milestones (workspace_id, due_date);

drop trigger if exists trg_milestones_updated_at on public.milestones;
create trigger trg_milestones_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

-- Tasks (Kanban & to-do)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  milestone_id uuid references public.milestones(id) on delete set null,
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '' check (char_length(description) <= 3000),
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  due_date date,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_workspace_status on public.tasks (workspace_id, status, position);
create index if not exists idx_tasks_assignee on public.tasks (assignee_id) where status <> 'completed';

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_task_comments_task on public.task_comments (task_id, created_at);

drop trigger if exists trg_task_comments_updated_at on public.task_comments;
create trigger trg_task_comments_updated_at
  before update on public.task_comments
  for each row execute function public.set_updated_at();

-- Shared workspace links
create table if not exists public.workspace_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  url text not null check (url ~* '^https://'),
  category text not null default 'general' check (char_length(category) <= 40),
  added_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Workspace announcements
create table if not exists public.workspace_announcements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 140),
  body text not null check (char_length(body) between 2 and 3000),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- Workspace document attachments
create table if not exists public.workspace_attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null check (char_length(storage_path) <= 400),
  file_name text not null check (char_length(file_name) <= 180),
  mime_type text not null check (char_length(mime_type) <= 120),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 15728640),
  sha256_hash text check (sha256_hash is null or char_length(sha256_hash) = 64),
  scan_status text not null default 'quarantined' check (scan_status in ('quarantined', 'clean', 'rejected')),
  created_at timestamptz not null default now()
);

-- Activity feed
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (char_length(event_type) <= 64),
  summary text not null check (char_length(summary) <= 400),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_events_workspace on public.activity_events (workspace_id, created_at desc);

-- Notifications & Preferences
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (char_length(type) <= 64),
  title text not null check (char_length(title) <= 140),
  body text not null default '' check (char_length(body) <= 500),
  href text check (href is null or (href ~ '^/' and href !~ '^//')),
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  in_app_connections boolean not null default true,
  in_app_applications boolean not null default true,
  in_app_messages boolean not null default true,
  in_app_workspace boolean not null default true,
  in_app_security boolean not null default true,
  email_connections boolean not null default false,
  email_applications boolean not null default false,
  email_messages boolean not null default false,
  email_workspace boolean not null default false,
  email_security boolean not null default true,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_notification_prefs_updated_at on public.notification_preferences;
create trigger trg_notification_prefs_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

-- Enable Supabase Realtime safely for messages and notifications
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;
