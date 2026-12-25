# API Security Matrix — Vestrio (`/api/v1`)

All 30 versioned REST endpoints live under `src/app/api/v1/` and share a common contract ([openapi.yaml](openapi.yaml)) designed for both the web app and future native Kotlin (Android) and Swift (iOS) clients.

## 1. Endpoint Inventory

- **Public / Discovery:** `health`, `skills`, `startups` (`GET`), `startups/[id]` (`GET`), `startups/[id]/positions` (`GET`), `builders` (`GET`)
- **Identity & Onboarding:** `me` (`GET`/`PATCH`), `onboarding` (`POST`), `privacy` (`GET`/`POST`), `privacy/export` (`GET`)
- **Marketplace & Matching:** `startups` (`POST`), `startups/[id]` (`PATCH`/`DELETE`), `startups/[id]/positions` (`POST`), `saved-startups` (`GET`/`POST`), `applications` (`GET`/`POST`), `applications/[id]` (`PATCH`), `matches` (`GET`)
- **Connections & Messaging:** `connections` (`GET`/`POST`), `connections/[id]` (`PATCH`), `blocks` (`GET`/`POST`/`DELETE`), `conversations` (`GET`/`POST`), `conversations/[id]/messages` (`GET`/`POST`)
- **Workspaces & Notifications:** `workspaces` (`GET`/`POST`), `workspaces/[id]` (`GET`), `workspaces/[id]/tasks` (`POST`), `workspaces/[id]/milestones` (`POST`/`PATCH`), `workspaces/[id]/announcements` (`POST`), `tasks/[id]` (`PATCH`/`DELETE`), `notifications` (`GET`/`PATCH`)
- **Safety, Uploads & Admin:** `reports` (`GET`/`POST`), `uploads` (`POST`), `admin/overview` (`GET`), `admin/moderation` (`POST`)

## 2. OWASP API Security Top 10 (2023) Controls

| Risk | Implemented Control |
| --- | --- |
| **API1: Broken Object Level Authorization (BOLA/IDOR)** | `requireSession()` + explicit ownership/membership checks + PostgreSQL RLS on all 43 tables. UUID validation via `isValidUuid()` before queries. |
| **API2: Broken Authentication** | Supabase Auth PKCE OAuth (`openid email profile` only) + verified `supabase.auth.getUser()` server-side checks. No `localStorage` tokens. Cookie fast-path never grants access without server verification. |
| **API3: Broken Object Property Level Authorization (Mass Assignment)** | Strict Zod v4 `.parse()` schemas on every mutation; explicit field allowlists before `.update()` / `.insert()`. Users cannot mutate `account_status`, `roles`, or `is_admin`. |
| **API4: Unrestricted Resource Consumption** | `enforceRateLimit()` on every route (with optional per-user scoping `userId`), `readJsonBody(request, maxBytes)` request size caps, bounded pagination, and `MAX_LOCAL_KEYS = 10_000` fallback guard. |
| **API5: Broken Function Level Authorization** | `isStaffRole()` checks for `/api/v1/admin/*`; `user_roles` locked down from client writes. Privileged MFA requirement configured (`REQUIRE_ADMIN_MFA=true`). |
| **API6: Unrestricted Access to Sensitive Business Flows** | Duplicate-prevention unique indexes (`idx_unique_active_connection_pair`, `idx_unique_general_application`, `idx_profiles_lower_username`), rate limits on reports/applications/exports/uploads. |
| **API7: Server-Side Request Forgery (SSRF)** | Zero user-controlled server-side `fetch()` calls. URL validation enforces `https://` and domain rules (`src/lib/security/urls.ts`). |
| **API8: Security Misconfiguration** | Per-request nonce CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, COOP, CORP, Permissions-Policy, `Cache-Control: no-store` on `/api/*` (`src/proxy.ts`, `next.config.ts`). |
| **API9: Improper Inventory Management** | Single versioned prefix `/api/v1/*`, documented in [openapi.yaml](openapi.yaml) and [API_DOCUMENTATION.md](API_DOCUMENTATION.md). |
| **API10: Unsafe Consumption of APIs** | External Upstash Redis rate-limit fetch uses `AbortSignal.timeout(2500)` and fails safely without leaking secrets. |

## 3. Authentication & Header Rules

- **Error Hygiene:** `apiError()` converts database and unexpected failures via `mapDatabaseError()` into safe, user-facing messages (`409` for username/application conflicts) without returning SQL text, stack traces, or environment variable names.
- **Open Redirect Prevention:** `sanitizeRedirectPath()` restricts `?next=` parameters strictly to relative same-origin paths.
- **File Uploads (`src/lib/security/uploads.ts`):** Extension allowlist, MIME type validation, file-signature (magic bytes) verification, size limits, sanitized filenames, private storage by default, executable rejection.

## 4. Residual Gaps Before High-Traffic Launch

- Provision distributed Redis (`RATE_LIMIT_REDIS_REST_URL` / `RATE_LIMIT_REDIS_REST_TOKEN`) for consistent multi-instance rate limits across Workers/Cloud Run.
- Configure `SUPABASE_SERVICE_ROLE_KEY` as a Worker Secret to enable server-side notifications, 1:1 conversation creation, and admin console aggregates.
- Execute live multi-account cross-tenant BOLA/RLS tests and OWASP ZAP Baseline scan on staging.
