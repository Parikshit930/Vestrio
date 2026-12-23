-- ==============================================================================
-- VESTRIO Migration 0006: Security Helper Functions, RLS Policies & Storage
-- Strict OWASP ASVS 5.0.0 L2 access isolation, zero recursion, least privilege
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Helper Functions (SECURITY DEFINER with empty search_path for safety)
-- ------------------------------------------------------------------------------

create or replace function public.has_app_role(check_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.revoked_at is null
      and ur.role = any(check_roles)
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_app_role(array['admin', 'super_admin']::public.app_role[]);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_app_role(array['moderator', 'support', 'admin', 'super_admin']::public.app_role[]);
$$;

create or replace function public.is_blocked_pair(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_blocks ub
    where (ub.blocker_id = user_a and ub.blocked_id = user_b)
       or (ub.blocker_id = user_b and ub.blocked_id = user_a)
  );
$$;

create or replace function public.is_startup_owner(p_startup_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.startups s
    where s.id = p_startup_id
      and s.owner_id = (select auth.uid())
      and s.deleted_at is null
  );
$$;

create or replace function public.is_startup_member(p_startup_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.startup_members sm
    where sm.startup_id = p_startup_id
      and sm.user_id = (select auth.uid())
      and sm.left_at is null
  );
$$;

create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_workspace_admin(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
      and wm.role in ('owner', 'admin')
  );
$$;

create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.user_id = (select auth.uid())
  );
$$;

revoke all on function public.has_app_role(public.app_role[]) from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_staff() from public;
revoke all on function public.is_blocked_pair(uuid, uuid) from public;
revoke all on function public.is_startup_owner(uuid) from public;
revoke all on function public.is_startup_member(uuid) from public;
revoke all on function public.is_workspace_member(uuid) from public;
revoke all on function public.is_workspace_admin(uuid) from public;
revoke all on function public.is_conversation_member(uuid) from public;

grant execute on function public.has_app_role(public.app_role[]) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_blocked_pair(uuid, uuid) to authenticated;
grant execute on function public.is_startup_owner(uuid) to authenticated;
grant execute on function public.is_startup_member(uuid) to authenticated;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;
grant execute on function public.is_conversation_member(uuid) to authenticated;

-- ------------------------------------------------------------------------------
-- Enable RLS on ALL user-facing & operational tables
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.user_roles enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.portfolios enable row level security;
alter table public.startups enable row level security;
alter table public.startup_private_details enable row level security;
alter table public.startup_positions enable row level security;
alter table public.startup_members enable row level security;
alter table public.applications enable row level security;
alter table public.saved_startups enable row level security;
alter table public.matches enable row level security;
alter table public.user_blocks enable row level security;
alter table public.connection_requests enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.team_term_revisions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_attachments enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.workspace_links enable row level security;
alter table public.workspace_announcements enable row level security;
alter table public.workspace_attachments enable row level security;
alter table public.activity_events enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.appeals enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.policy_versions enable row level security;
alter table public.consent_records enable row level security;
alter table public.privacy_requests enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.security_events enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.feature_flags enable row level security;

-- ------------------------------------------------------------------------------
-- PROFILES & PRIVATE PROFILE
-- ------------------------------------------------------------------------------
create policy "profiles_select_public_or_authorized"
  on public.profiles for select
  using (
    id = (select auth.uid())
    or (
      deleted_at is null
      and account_status = 'active'
      and visibility = 'public'
      and not (
        (select auth.uid()) is not null
        and public.is_blocked_pair((select auth.uid()), id)
      )
    )
    or (
      (select auth.uid()) is not null
      and deleted_at is null
      and account_status = 'active'
      and visibility = 'members_only'
      and not public.is_blocked_pair((select auth.uid()), id)
    )
    or ((select auth.uid()) is not null and public.is_staff())
  );

create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

-- Prevent users from altering account_status directly via update
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and account_status = (select p.account_status from public.profiles p where p.id = (select auth.uid()))
  );

create policy "profile_private_select_self"
  on public.profile_private for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "profile_private_insert_self"
  on public.profile_private for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "profile_private_update_self"
  on public.profile_private for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- USER ROLES (read own; mutations strictly via service_role / trusted backend)
create policy "user_roles_select_own_or_admin"
  on public.user_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- SKILLS (public read-only taxonomy)
create policy "skills_select_active"
  on public.skills for select
  using (is_active = true);

-- USER SKILLS
create policy "user_skills_select"
  on public.user_skills for select
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = user_skills.user_id
        and p.deleted_at is null
        and p.account_status = 'active'
        and (
          p.visibility = 'public'
          or ((select auth.uid()) is not null and p.visibility = 'members_only')
        )
    )
  );

create policy "user_skills_manage_self"
  on public.user_skills for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- PORTFOLIOS
create policy "portfolios_select"
  on public.portfolios for select
  using (
    user_id = (select auth.uid())
    or (
      is_public = true
      and exists (
        select 1 from public.profiles p
        where p.id = portfolios.user_id
          and p.deleted_at is null
          and p.account_status = 'active'
          and (p.visibility = 'public' or ((select auth.uid()) is not null and p.visibility = 'members_only'))
      )
    )
  );

create policy "portfolios_manage_self"
  on public.portfolios for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ------------------------------------------------------------------------------
-- STARTUPS & CONFIDENTIAL DETAILS
-- ------------------------------------------------------------------------------
create policy "startups_select"
  on public.startups for select
  using (
    owner_id = (select auth.uid())
    or public.is_startup_member(id)
    or (
      deleted_at is null
      and status = 'published'
      and visibility = 'public'
    )
    or (
      (select auth.uid()) is not null
      and deleted_at is null
      and status = 'published'
      and visibility = 'members_only'
    )
    or ((select auth.uid()) is not null and public.is_staff())
  );

create policy "startups_insert_owner"
  on public.startups for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "startups_update_owner"
  on public.startups for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "startups_delete_owner"
  on public.startups for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- Private startup details strictly gated
create policy "startup_private_select"
  on public.startup_private_details for select
  using (
    public.is_startup_owner(startup_id)
    or public.is_startup_member(startup_id)
    or exists (
      select 1 from public.startups s
      where s.id = startup_private_details.startup_id
        and s.deleted_at is null
        and s.status = 'published'
        and s.is_details_public = true
        and (s.visibility = 'public' or ((select auth.uid()) is not null and s.visibility = 'members_only'))
    )
    or ((select auth.uid()) is not null and public.is_admin())
  );

create policy "startup_private_manage_owner"
  on public.startup_private_details for all
  to authenticated
  using (public.is_startup_owner(startup_id))
  with check (public.is_startup_owner(startup_id));

-- POSITIONS
create policy "startup_positions_select"
  on public.startup_positions for select
  using (
    public.is_startup_owner(startup_id)
    or public.is_startup_member(startup_id)
    or exists (
      select 1 from public.startups s
      where s.id = startup_positions.startup_id
        and s.deleted_at is null
        and s.status = 'published'
        and (s.visibility = 'public' or ((select auth.uid()) is not null and s.visibility = 'members_only'))
    )
  );

create policy "startup_positions_manage_owner"
  on public.startup_positions for all
  to authenticated
  using (public.is_startup_owner(startup_id))
  with check (public.is_startup_owner(startup_id));

-- STARTUP MEMBERS (terms protected — updates handled via trusted server routes)
create policy "startup_members_select"
  on public.startup_members for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_startup_owner(startup_id)
    or public.is_startup_member(startup_id)
  );

-- APPLICATIONS
create policy "applications_select"
  on public.applications for select
  to authenticated
  using (
    applicant_id = (select auth.uid())
    or public.is_startup_owner(startup_id)
  );

create policy "applications_insert_self"
  on public.applications for insert
  to authenticated
  with check (
    applicant_id = (select auth.uid())
    and status = 'pending'
    and not public.is_startup_owner(startup_id)
  );

create policy "applications_update_parties"
  on public.applications for update
  to authenticated
  using (
    applicant_id = (select auth.uid())
    or public.is_startup_owner(startup_id)
  )
  with check (
    (applicant_id = (select auth.uid()) and status = 'withdrawn')
    or public.is_startup_owner(startup_id)
  );

-- SAVED STARTUPS
create policy "saved_startups_self"
  on public.saved_startups for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- MATCHES
create policy "matches_select_parties"
  on public.matches for select
  to authenticated
  using (
    builder_id = (select auth.uid())
    or public.is_startup_owner(startup_id)
  );

-- ------------------------------------------------------------------------------
-- BLOCKS & CONNECTIONS
-- ------------------------------------------------------------------------------
create policy "user_blocks_self"
  on public.user_blocks for all
  to authenticated
  using (blocker_id = (select auth.uid()))
  with check (blocker_id = (select auth.uid()) and blocked_id <> (select auth.uid()));

create policy "connections_select_parties"
  on public.connection_requests for select
  to authenticated
  using (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create policy "connections_insert_requester"
  on public.connection_requests for insert
  to authenticated
  with check (
    requester_id = (select auth.uid())
    and status = 'pending'
    and not public.is_blocked_pair(requester_id, recipient_id)
  );

create policy "connections_update_parties"
  on public.connection_requests for update
  to authenticated
  using (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()))
  with check (
    (requester_id = (select auth.uid()) and status = 'withdrawn')
    or (recipient_id = (select auth.uid()) and status in ('accepted', 'rejected', 'blocked'))
  );

-- ------------------------------------------------------------------------------
-- WORKSPACES, TASKS & MILESTONES
-- ------------------------------------------------------------------------------
create policy "workspaces_select_member"
  on public.workspaces for select
  to authenticated
  using (owner_id = (select auth.uid()) or public.is_workspace_member(id));

create policy "workspaces_insert_owner"
  on public.workspaces for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "workspaces_update_admin"
  on public.workspaces for update
  to authenticated
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));

create policy "workspace_members_select"
  on public.workspace_members for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "workspace_members_insert_admin"
  on public.workspace_members for insert
  to authenticated
  with check (
    public.is_workspace_admin(workspace_id)
    or (
      user_id = (select auth.uid())
      and role = 'owner'
      and exists (
        select 1 from public.workspaces w
        where w.id = workspace_members.workspace_id
          and w.owner_id = (select auth.uid())
      )
    )
  );

create policy "workspace_members_delete_admin_or_self"
  on public.workspace_members for delete
  to authenticated
  using (
    public.is_workspace_admin(workspace_id)
    or (user_id = (select auth.uid()) and role <> 'owner')
  );

create policy "team_terms_select_parties"
  on public.team_term_revisions for select
  to authenticated
  using (
    member_user_id = (select auth.uid())
    or public.is_workspace_admin(workspace_id)
  );

create policy "team_terms_insert_admin"
  on public.team_term_revisions for insert
  to authenticated
  with check (
    public.is_workspace_admin(workspace_id)
    and proposed_by = (select auth.uid())
  );

-- Only the affected member can acknowledge their own proposed terms
create policy "team_terms_ack_self"
  on public.team_term_revisions for update
  to authenticated
  using (member_user_id = (select auth.uid()) and acknowledged_by_member_at is null)
  with check (member_user_id = (select auth.uid()) and acknowledged_by_member_at is not null);

-- Milestones, Tasks, Comments, Links, Announcements, Attachments, Activity
create policy "milestones_member"
  on public.milestones for all
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "tasks_member"
  on public.tasks for all
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "task_comments_select"
  on public.task_comments for select
  to authenticated
  using (exists (
    select 1 from public.tasks t
    where t.id = task_comments.task_id and public.is_workspace_member(t.workspace_id)
  ));

create policy "task_comments_insert"
  on public.task_comments for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = task_comments.task_id and public.is_workspace_member(t.workspace_id)
    )
  );

create policy "task_comments_delete_self"
  on public.task_comments for delete
  to authenticated
  using (author_id = (select auth.uid()));

create policy "workspace_links_member"
  on public.workspace_links for all
  to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id) and added_by = (select auth.uid()));

create policy "workspace_announcements_select"
  on public.workspace_announcements for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "workspace_announcements_manage_admin"
  on public.workspace_announcements for insert
  to authenticated
  with check (public.is_workspace_admin(workspace_id) and author_id = (select auth.uid()));

create policy "workspace_attachments_select"
  on public.workspace_attachments for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "workspace_attachments_insert"
  on public.workspace_attachments for insert
  to authenticated
  with check (public.is_workspace_member(workspace_id) and uploader_id = (select auth.uid()));

create policy "activity_events_select"
  on public.activity_events for select
  to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "activity_events_insert"
  on public.activity_events for insert
  to authenticated
  with check (public.is_workspace_member(workspace_id));

-- ------------------------------------------------------------------------------
-- MESSAGING (strictly private to authorized conversation members; NOT admin-readable by default)
-- ------------------------------------------------------------------------------
create policy "conversations_select_member"
  on public.conversations for select
  to authenticated
  using (public.is_conversation_member(id));

create policy "conversations_insert_auth"
  on public.conversations for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "conversation_members_select"
  on public.conversation_members for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "conversation_members_update_self"
  on public.conversation_members for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "messages_select_member"
  on public.messages for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "messages_insert_member"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_conversation_member(conversation_id)
  );

create policy "messages_update_sender"
  on public.messages for update
  to authenticated
  using (sender_id = (select auth.uid()))
  with check (sender_id = (select auth.uid()));

create policy "message_attachments_select"
  on public.message_attachments for select
  to authenticated
  using (exists (
    select 1 from public.messages m
    where m.id = message_attachments.message_id
      and public.is_conversation_member(m.conversation_id)
  ));

create policy "message_attachments_insert"
  on public.message_attachments for insert
  to authenticated
  with check (
    uploader_id = (select auth.uid())
    and exists (
      select 1 from public.messages m
      where m.id = message_attachments.message_id
        and public.is_conversation_member(m.conversation_id)
    )
  );

-- ------------------------------------------------------------------------------
-- NOTIFICATIONS
-- ------------------------------------------------------------------------------
create policy "notifications_select_self"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_update_self"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notification_prefs_self"
  on public.notification_preferences for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ------------------------------------------------------------------------------
-- TRUST, SAFETY, COMPLIANCE & ADMIN
-- ------------------------------------------------------------------------------
create policy "reports_select_own_or_staff"
  on public.reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or public.is_staff());

create policy "reports_insert_self"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

create policy "moderation_actions_select_staff_or_target"
  on public.moderation_actions for select
  to authenticated
  using (target_user_id = (select auth.uid()) or public.is_staff());

create policy "appeals_select_own_or_staff"
  on public.appeals for select
  to authenticated
  using (appellant_id = (select auth.uid()) or public.is_staff());

create policy "appeals_insert_self"
  on public.appeals for insert
  to authenticated
  with check (appellant_id = (select auth.uid()) and status = 'pending');

create policy "admin_audit_logs_select_admin"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

create policy "policy_versions_select_public"
  on public.policy_versions for select
  using (true);

create policy "consent_records_select_own"
  on public.consent_records for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy "consent_records_insert_self"
  on public.consent_records for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "privacy_requests_select_own_or_staff"
  on public.privacy_requests for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "privacy_requests_insert_self"
  on public.privacy_requests for insert
  to authenticated
  with check (user_id = (select auth.uid()) and status = 'submitted');

create policy "account_deletion_select_own_or_admin"
  on public.account_deletion_requests for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy "account_deletion_manage_own"
  on public.account_deletion_requests for insert
  to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

create policy "account_deletion_cancel_own"
  on public.account_deletion_requests for update
  to authenticated
  using (user_id = (select auth.uid()) and status = 'pending')
  with check (user_id = (select auth.uid()) and status = 'cancelled');

create policy "security_events_select_admin"
  on public.security_events for select
  to authenticated
  using (public.is_admin());

create policy "subscription_plans_select_public"
  on public.subscription_plans for select
  using (is_public = true or ((select auth.uid()) is not null and public.is_admin()));

create policy "user_subscriptions_select_own"
  on public.user_subscriptions for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy "feature_flags_select_auth"
  on public.feature_flags for select
  using (true);

-- ------------------------------------------------------------------------------
-- STORAGE BUCKETS (PRIVATE BY DEFAULT; served via short-lived signed URLs)
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('startup-logos', 'startup-logos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('portfolios', 'portfolios', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('message-attachments', 'message-attachments', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain']),
  ('workspace-docs', 'workspace-docs', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain', 'text/csv'])
on conflict (id) do nothing;

-- User can upload/read/delete ONLY inside their own folder prefix `<uid>/...`
create policy "storage_avatars_own_rw"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "storage_portfolios_own_rw"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'portfolios' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'portfolios' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "storage_startup_logos_owner_rw"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'startup-logos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'startup-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
