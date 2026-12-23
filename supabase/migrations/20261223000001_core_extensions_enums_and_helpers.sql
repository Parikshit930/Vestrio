-- ==============================================================================
-- VESTRIO Migration 0001: Extensions, Enums, and Utility Triggers
-- Region target: Supabase PostgreSQL (ap-south-1, Mumbai)
-- Security baseline: OWASP ASVS 5.0.0 L2 + least-privilege search_path=""
-- ==============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- Create app_role enum for strict RBAC (separate from workspace/startup roles)
do $$ begin
  create type public.app_role as enum (
    'user',
    'moderator',
    'support',
    'admin',
    'super_admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.user_intent as enum ('founder', 'builder', 'both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.experience_level as enum ('beginner', 'intermediate', 'advanced', 'lead', 'executive');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.work_arrangement as enum ('remote', 'hybrid', 'onsite', 'flexible');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.compensation_model as enum ('equity', 'paid', 'stipend', 'hybrid_paid_equity', 'volunteer', 'undecided');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.profile_visibility as enum ('public', 'members_only', 'private');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.startup_stage as enum ('idea', 'validation', 'prototype', 'mvp', 'early_traction', 'growth');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.startup_visibility as enum ('public', 'members_only', 'unlisted', 'private');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.startup_status as enum ('draft', 'published', 'paused', 'archived', 'removed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.application_status as enum ('pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.connection_status as enum ('pending', 'accepted', 'rejected', 'withdrawn', 'blocked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.conversation_type as enum ('direct', 'team_group');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.workspace_role as enum ('owner', 'admin', 'member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_status as enum ('backlog', 'todo', 'in_progress', 'in_review', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'under_review', 'action_taken', 'dismissed', 'escalated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_category as enum (
    'spam',
    'harassment',
    'impersonation',
    'fraud_scam',
    'intellectual_property',
    'unlawful_content',
    'privacy_violation',
    'safety_concern',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.appeal_status as enum ('pending', 'under_review', 'upheld', 'overturned');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.privacy_request_type as enum ('access', 'export', 'correction', 'withdrawal', 'erasure', 'grievance');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.privacy_request_status as enum ('submitted', 'verifying', 'in_progress', 'completed', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_status as enum ('active', 'suspended', 'banned', 'pending_deletion', 'deleted');
exception when duplicate_object then null; end $$;

-- Shared trigger: keep updated_at accurate
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.timezone('utc', pg_catalog.now());
  return new;
end;
$$;

-- Shared trigger: enforce append-only immutability on audit & consent records
create or replace function public.prevent_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Table % is append-only; % operations are prohibited.', tg_table_name, tg_op;
end;
$$;
