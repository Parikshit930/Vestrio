-- ==============================================================================
-- VESTRIO Migration 0007: Supabase Security Advisor Hardening
-- ==============================================================================

create schema if not exists extensions;
alter extension pg_trgm set schema extensions;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.has_app_role(public.app_role[]) from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_staff() from public, anon;
revoke all on function public.is_blocked_pair(uuid, uuid) from public, anon;
revoke all on function public.is_startup_owner(uuid) from public, anon;
revoke all on function public.is_startup_member(uuid) from public, anon;
revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.is_workspace_admin(uuid) from public, anon;
revoke all on function public.is_conversation_member(uuid) from public, anon;
