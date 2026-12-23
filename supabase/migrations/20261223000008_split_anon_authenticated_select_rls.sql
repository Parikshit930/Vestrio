-- ==============================================================================
-- VESTRIO Migration 0008: Split anon vs authenticated SELECT policies
-- Prevents anon from evaluating SECURITY DEFINER helper functions (42501)
-- while keeping EXECUTE revoked from anon.
-- ==============================================================================

drop policy if exists "profiles_select_public_or_authorized" on public.profiles;
create policy "profiles_select_anon" on public.profiles for select to anon
  using (deleted_at is null and account_status = 'active' and visibility = 'public');
create policy "profiles_select_auth" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (deleted_at is null and account_status = 'active' and visibility in ('public', 'members_only') and not public.is_blocked_pair((select auth.uid()), id))
    or public.is_staff()
  );

drop policy if exists "startups_select" on public.startups;
create policy "startups_select_anon" on public.startups for select to anon
  using (deleted_at is null and status = 'published' and visibility = 'public');
create policy "startups_select_auth" on public.startups for select to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_startup_member(id)
    or (deleted_at is null and status = 'published' and visibility in ('public', 'members_only'))
    or public.is_staff()
  );

drop policy if exists "startup_private_select" on public.startup_private_details;
create policy "startup_private_select_anon" on public.startup_private_details for select to anon
  using (exists (
    select 1 from public.startups s
    where s.id = startup_private_details.startup_id
      and s.deleted_at is null and s.status = 'published' and s.visibility = 'public' and s.is_details_public = true
  ));
create policy "startup_private_select_auth" on public.startup_private_details for select to authenticated
  using (
    public.is_startup_owner(startup_id)
    or public.is_startup_member(startup_id)
    or exists (
      select 1 from public.startups s
      where s.id = startup_private_details.startup_id
        and s.deleted_at is null and s.status = 'published' and s.is_details_public = true
        and s.visibility in ('public', 'members_only')
    )
    or public.is_admin()
  );

drop policy if exists "startup_positions_select" on public.startup_positions;
create policy "startup_positions_select_anon" on public.startup_positions for select to anon
  using (exists (
    select 1 from public.startups s
    where s.id = startup_positions.startup_id
      and s.deleted_at is null and s.status = 'published' and s.visibility = 'public'
  ));
create policy "startup_positions_select_auth" on public.startup_positions for select to authenticated
  using (
    public.is_startup_owner(startup_id)
    or public.is_startup_member(startup_id)
    or exists (
      select 1 from public.startups s
      where s.id = startup_positions.startup_id
        and s.deleted_at is null and s.status = 'published'
        and s.visibility in ('public', 'members_only')
    )
  );
