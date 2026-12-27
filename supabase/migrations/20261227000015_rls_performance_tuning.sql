-- ==============================================================================
-- VESTRIO Migration 0015: RLS Performance Tuning
-- 1. Fixes all 14 auth_rls_initplan warnings (wraps auth.uid() in select subquery)
-- 2. Fixes all 4 multiple_permissive_policies warnings (splits FOR ALL -> I/U/D)
-- ==============================================================================

-- PITCHES
drop policy if exists "pitches_select_auth" on public.pitches;
create policy "pitches_select_auth"
  on public.pitches for select to authenticated
  using (
    deleted_at is null and (
      owner_id = (select auth.uid())
      or (status = 'published' and visibility in ('public', 'members_only'))
    )
  );

drop policy if exists "pitches_insert_owner" on public.pitches;
create policy "pitches_insert_owner"
  on public.pitches for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "pitches_update_owner" on public.pitches;
create policy "pitches_update_owner"
  on public.pitches for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "pitches_delete_owner" on public.pitches;
create policy "pitches_delete_owner"
  on public.pitches for delete to authenticated
  using (owner_id = (select auth.uid()));

-- PITCH INTERESTS
drop policy if exists "pitch_interests_select" on public.pitch_interests;
create policy "pitch_interests_select"
  on public.pitch_interests for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.pitches p where p.id = pitch_id and p.owner_id = (select auth.uid()))
  );

drop policy if exists "pitch_interests_insert" on public.pitch_interests;
create policy "pitch_interests_insert"
  on public.pitch_interests for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "pitch_interests_delete" on public.pitch_interests;
create policy "pitch_interests_delete"
  on public.pitch_interests for delete to authenticated
  using (user_id = (select auth.uid()));

-- MEETINGS
drop policy if exists "meetings_select_auth" on public.meetings;
create policy "meetings_select_auth"
  on public.meetings for select to authenticated
  using (
    host_id = (select auth.uid())
    or public.is_meeting_participant(id)
    or (workspace_id is not null and public.is_workspace_member(workspace_id))
  );

drop policy if exists "meetings_insert_host" on public.meetings;
create policy "meetings_insert_host"
  on public.meetings for insert to authenticated
  with check (host_id = (select auth.uid()));

drop policy if exists "meetings_update_host" on public.meetings;
create policy "meetings_update_host"
  on public.meetings for update to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()));

drop policy if exists "meetings_delete_host" on public.meetings;
create policy "meetings_delete_host"
  on public.meetings for delete to authenticated
  using (host_id = (select auth.uid()));

-- MEETING PARTICIPANTS
drop policy if exists "meeting_participants_select" on public.meeting_participants;
create policy "meeting_participants_select"
  on public.meeting_participants for select to authenticated
  using (user_id = (select auth.uid()) or public.is_meeting_host(meeting_id));

drop policy if exists "meeting_participants_update_self_or_host" on public.meeting_participants;
create policy "meeting_participants_update_self_or_host"
  on public.meeting_participants for update to authenticated
  using (user_id = (select auth.uid()) or public.is_meeting_host(meeting_id))
  with check (user_id = (select auth.uid()) or public.is_meeting_host(meeting_id));

drop policy if exists "meeting_participants_delete_self_or_host" on public.meeting_participants;
create policy "meeting_participants_delete_self_or_host"
  on public.meeting_participants for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_meeting_host(meeting_id));

-- SPLIT FOR ALL -> INSERT/UPDATE/DELETE (eliminates duplicate permissive SELECT checks)
drop policy if exists "portfolios_manage_self" on public.portfolios;
create policy "portfolios_insert_self" on public.portfolios for insert to authenticated with check (user_id = (select auth.uid()));
create policy "portfolios_update_self" on public.portfolios for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "portfolios_delete_self" on public.portfolios for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "user_skills_manage_self" on public.user_skills;
create policy "user_skills_insert_self" on public.user_skills for insert to authenticated with check (user_id = (select auth.uid()));
create policy "user_skills_update_self" on public.user_skills for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "user_skills_delete_self" on public.user_skills for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "startup_positions_manage_owner" on public.startup_positions;
create policy "startup_positions_insert_owner" on public.startup_positions for insert to authenticated with check (public.is_startup_owner(startup_id));
create policy "startup_positions_update_owner" on public.startup_positions for update to authenticated using (public.is_startup_owner(startup_id)) with check (public.is_startup_owner(startup_id));
create policy "startup_positions_delete_owner" on public.startup_positions for delete to authenticated using (public.is_startup_owner(startup_id));

drop policy if exists "startup_private_manage_owner" on public.startup_private_details;
create policy "startup_private_insert_owner" on public.startup_private_details for insert to authenticated with check (public.is_startup_owner(startup_id));
create policy "startup_private_update_owner" on public.startup_private_details for update to authenticated using (public.is_startup_owner(startup_id)) with check (public.is_startup_owner(startup_id));
create policy "startup_private_delete_owner" on public.startup_private_details for delete to authenticated using (public.is_startup_owner(startup_id));
