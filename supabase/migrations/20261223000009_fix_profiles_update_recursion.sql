-- ==============================================================================
-- VESTRIO Migration 0009: Fix infinite recursion (42P17) in profiles_update_self
-- Uses a SECURITY DEFINER helper with SET search_path = '' to preserve
-- account_status tamper protection without self-querying under RLS.
-- ==============================================================================

create or replace function public.get_my_account_status()
returns public.account_status
language sql
stable
security definer
set search_path = ''
as $$
  select p.account_status
  from public.profiles p
  where p.id = (select auth.uid())
  limit 1;
$$;

revoke all on function public.get_my_account_status() from public, anon;
grant execute on function public.get_my_account_status() to authenticated;

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and account_status = public.get_my_account_status()
  );
