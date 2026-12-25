# Database Indexes, Query Standards & Connection Budget — Vestrio

This document tracks the **exact indexes** deployed across `supabase/migrations/20261223000001..000010` and the query optimization standards used to keep PostgreSQL load low as accounts grow.

## 1. Deployed Index Inventory

### Identity & Profiles (`0002`, `0010`)
| Index | Table | Type / Filter | Purpose |
| --- | --- | --- | --- |
| `idx_profiles_username` | `profiles` | B-tree | Exact username lookup |
| `idx_profiles_lower_username` | `profiles` | Unique B-tree on `lower(username) where username is not null` | Case-insensitive multi-account username uniqueness |
| `idx_profiles_visibility_status` | `profiles` | Composite partial `(visibility, account_status) where deleted_at is null` | Builder discovery filtering |
| `idx_profiles_intent` | `profiles` | Partial `(intent) where deleted_at is null` | Founder/builder role filtering |
| `idx_profiles_search` | `profiles` | GIN (`to_tsvector('english', full_name, headline, bio)`) | Full-text builder search |
| `idx_profiles_industries` | `profiles` | GIN (`preferred_industries`) | Array overlap industry filter |
| `idx_user_roles_user_active` | `user_roles` | Partial `(user_id) where revoked_at is null` | Fast RBAC role lookup |
| `idx_skills_category` | `skills` | Partial `(category) where is_active = true` | Skills taxonomy listing |
| `idx_user_skills_skill` | `user_skills` | B-tree `(skill_id)` | Reverse lookup by skill |
| `idx_portfolios_user` | `portfolios` | B-tree `(user_id)` | Portfolio loading |

### Marketplace & Matching (`0003`, `0010`)
| Index | Table | Type / Filter | Purpose |
| --- | --- | --- | --- |
| `idx_startups_owner` | `startups` | B-tree `(owner_id)` | Founder dashboard list |
| `idx_startups_discovery` | `startups` | Composite partial `(status, visibility, stage, industry) where deleted_at is null` | Public discovery filters |
| `idx_startups_skills` | `startups` | GIN (`required_skills`) | Skill array matching |
| `idx_startups_search` | `startups` | GIN (`to_tsvector('english', name, one_line_idea, industry, product_category)`) | Full-text startup search |
| `idx_startup_positions_startup` | `startup_positions` | Partial `(startup_id) where is_open = true` | Open role counts & listing |
| `idx_startup_members_user` | `startup_members` | Partial `(user_id) where left_at is null` | Active membership checks |
| `idx_applications_applicant` | `applications` | B-tree `(applicant_id)` | Builder applications view |
| `idx_applications_startup_status` | `applications` | Composite `(startup_id, status)` | Founder review queue |
| `idx_unique_general_application` | `applications` | Unique partial `(startup_id, applicant_id) where position_id is null and status <> 'withdrawn'` | Prevents duplicate active general applications |
| `idx_matches_startup_score` | `matches` | Composite `(startup_id, score desc)` | Top builder matches per startup |
| `idx_matches_builder_score` | `matches` | Composite `(builder_id, score desc)` | Top startup matches per builder |

### Connections, Messaging & Workspaces (`0004`)
| Index | Table | Type / Filter | Purpose |
| --- | --- | --- | --- |
| `idx_user_blocks_blocked` | `user_blocks` | B-tree `(blocked_id)` | Reverse block checks |
| `idx_unique_active_connection_pair` | `connection_requests` | Unique partial `(least(requester,recipient), greatest(requester,recipient)) where status in ('pending','accepted')` | Prevents duplicate/reversed requests |
| `idx_connection_requests_recipient` | `connection_requests` | Composite `(recipient_id, status)` | Incoming request inbox |
| `idx_connection_requests_requester` | `connection_requests` | Composite `(requester_id, status)` | Sent request list |
| `idx_workspaces_owner` | `workspaces` | B-tree `(owner_id)` | Owner lookup |
| `idx_workspace_members_user` | `workspace_members` | B-tree `(user_id)` | User workspace list |
| `idx_team_term_revisions_workspace` | `team_term_revisions` | Composite `(workspace_id, member_user_id)` | Term history audit |
| `idx_conversation_members_user` | `conversation_members` | B-tree `(user_id)` | Conversation inbox |
| `idx_messages_conversation_created` | `messages` | Composite `(conversation_id, created_at desc)` | Paginated message timeline |
| `idx_messages_search` | `messages` | GIN partial (`to_tsvector('english', body) where deleted_at is null`) | Authorized message search |
| `idx_message_attachments_msg` | `message_attachments` | B-tree `(message_id)` | Attachment lookup |
| `idx_milestones_workspace` | `milestones` | Composite `(workspace_id, due_date)` | Timeline sorting |
| `idx_tasks_workspace_status` | `tasks` | Composite `(workspace_id, status, position)` | Kanban board ordering |
| `idx_tasks_assignee` | `tasks` | Partial `(assignee_id) where status <> 'completed'` | Open assigned tasks |
| `idx_task_comments_task` | `task_comments` | Composite `(task_id, created_at)` | Ordered task comments |
| `idx_activity_events_workspace` | `activity_events` | Composite `(workspace_id, created_at desc)` | Recent workspace feed |
| `idx_notifications_user_unread` | `notifications` | Composite `(user_id, is_read, created_at desc)` | Unread count & feed |

### Trust, Safety, Compliance & Audit (`0005`)
| Index | Table | Type / Filter | Purpose |
| --- | --- | --- | --- |
| `idx_reports_status_due` | `reports` | Composite `(status, response_due_at)` | SLA grievance tracking |
| `idx_reports_reporter` | `reports` | B-tree `(reporter_id)` | Reporter history |
| `idx_moderation_actions_target_user` | `moderation_actions` | B-tree `(target_user_id)` | Enforcement history |
| `idx_admin_audit_logs_created` | `admin_audit_logs` | B-tree `(created_at desc)` | Audit timeline |
| `idx_admin_audit_logs_actor` | `admin_audit_logs` | Composite `(actor_id, created_at desc)` | Actor activity audit |
| `idx_consent_records_user` | `consent_records` | Composite `(user_id, created_at desc)` | Consent history |
| `idx_privacy_requests_user` | `privacy_requests` | Composite `(user_id, created_at desc)` | Data subject requests |
| `idx_privacy_requests_due` | `privacy_requests` | Composite `(status, resolution_due_at)` | Privacy SLA tracker |
| `idx_security_events_created` | `security_events` | B-tree `(created_at desc)` | Security event feed |
| `idx_security_events_severity` | `security_events` | Composite `(severity, created_at desc)` | High-severity alerting |

## 2. Query Standards

- Always select explicit columns (avoid unbounded `SELECT *` on tables with large text or private columns).
- Always enforce bounded pagination limits on list endpoints.
- Keep database writes short; never hold transactions open across outbound HTTP calls.
- All queries flow through parameterised Supabase PostgREST / prepared statements — zero string-concatenated SQL.
- Inspect slow queries in Supabase Dashboard → *Query Performance* (`pg_stat_statements`) and run `EXPLAIN ANALYZE` before adding new composite indexes.

## 3. Connection Budget Strategy

- **Current live stack (Cloudflare Workers → Supabase PostgREST HTTPS):** Workers communicate over HTTP/HTTPS via Supabase's managed connection pooler (Supavisor) rather than holding raw TCP PostgreSQL sockets per isolate, eliminating classic serverless connection-exhaustion failures.
- **Future GCP Cloud Run → Cloud SQL Blueprint (`infrastructure/terraform/`):**
  - Never deploy direct Cloud Run → Cloud SQL without budgeting: `max_instances × pool_size_per_instance ≤ max_connections × 0.70` (leaving 30% headroom for migrations, admin, monitoring, and autovacuum).
  - Example: for a `db-custom-2-7680` (`max_connections = 200`), reserve 60 connections → 140 app connections → with `pool_size = 5` per instance, cap `max_instances = 28` (or front with PgBouncer / Cloud SQL Managed Connection Pooling where edition-eligible).

## 4. Partitioning & Read Replica Triggers

Do **not** partition tables prematurely. Revisit only when measured metrics justify it:
- **Partition `messages` or `admin_audit_logs` by month:** When single-table size exceeds ~50 GB or index bloat degrades p95 insert/read latency.
- **Add read replica:** When sustained read CPU exceeds ~65% after caching public discovery responses in Redis/CDN.
