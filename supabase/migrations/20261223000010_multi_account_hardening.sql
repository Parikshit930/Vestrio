-- ==============================================================================
-- VESTRIO Migration 0010: Multi-Account Hardening
-- Prevents duplicate active general applications & case-insensitive username clashes
-- ==============================================================================

create unique index if not exists idx_unique_general_application
  on public.applications (startup_id, applicant_id)
  where position_id is null and status <> 'withdrawn';

create unique index if not exists idx_profiles_lower_username
  on public.profiles (lower(username))
  where username is not null;
