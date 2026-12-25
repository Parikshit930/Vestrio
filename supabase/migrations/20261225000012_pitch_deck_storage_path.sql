-- ==============================================================================
-- VESTRIO Migration 0012: Private Pitch Deck Storage Reference
-- Stores Supabase Storage object path (served strictly via short-lived signed URLs)
-- ==============================================================================

alter table public.pitches
  add column if not exists deck_storage_path text
  check (deck_storage_path is null or (char_length(deck_storage_path) <= 500 and deck_storage_path !~ '\.\.'));
