-- ==============================================================================
-- VESTRIO Migration 0014: Vestrio Encrypted Chat Engine & Community Lounge
-- 1. Adds 'community' (all-member lounge) and 'group' (custom private groups)
-- 2. Widens messages.body CHECK to fit AES-256-GCM base64url payloads
-- 3. Ensures unique single global community room via partial index
-- ==============================================================================

alter type public.conversation_type add value if not exists 'community';
alter type public.conversation_type add value if not exists 'group';

alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages
  add constraint messages_body_check
  check (char_length(body) >= 1 and char_length(body) <= 24000);

create unique index if not exists idx_unique_community_lounge
  on public.conversations (type)
  where type = 'community';
