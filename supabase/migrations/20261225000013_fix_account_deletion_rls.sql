-- ==============================================================================
-- VESTRIO Migration 0013: Fix Account Deletion Re-Request RLS
-- Allows a user who previously cancelled deletion to submit a new pending request
-- ==============================================================================

drop policy if exists "account_deletion_cancel_own" on public.account_deletion_requests;
create policy "account_deletion_update_own"
  on public.account_deletion_requests for update
  to authenticated
  using (user_id = (select auth.uid()) and status in ('pending', 'cancelled'))
  with check (user_id = (select auth.uid()) and status in ('pending', 'cancelled'));
