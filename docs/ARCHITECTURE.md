# System Architecture — Vestrio

## High-Level Topology

```text
Browser / PWA (Next.js 16 App Router, React 19, Tailwind v4)
  │
  ├── src/proxy.ts (Per-request CSP nonce + Supabase SSR session refresh + route guard)
  │
  ├── Public & Protected App Routes (SSR + RSC)
  │
  └── Versioned REST API (/api/v1/*)  <── Shared future contract for Kotlin/Swift apps
        ├── Rate Limiting (Upstash Redis REST / bounded local fallback)
        ├── Input Validation (Zod v4 schemas + request size limits)
        ├── Auth & RBAC + AAL2 MFA Verification (src/lib/auth/session.ts)
        ├── Deterministic Matching Engine (src/lib/matching/engine.ts)
        ├── Secure Upload Validation (magic bytes + allowlist + sanitization)
        └── Supabase PostgreSQL (ap-south-1 Mumbai) + Auth + Realtime + Storage
              └── Row Level Security (RLS) enforced on every table
```

## Key Architectural Decisions

1. **Modular Monolith over Microservices:** Keeps cost low, deployments atomic, and security boundaries auditable on Google Cloud Run (`asia-south1`).
2. **Defense-in-Depth Authorization:** Every sensitive action checks identity and resource ownership in the API route handler **and** independently inside PostgreSQL RLS policies.
3. **Separated Public vs Confidential Data:** `startups` stores public discovery summaries while `startup_private_details` isolates confidential strategy unless `is_details_public = true`. Similarly, `profile_private` separates private preferences and age confirmation from `profiles`.
4. **Immutable Auditability:** `admin_audit_logs`, `consent_records`, and `team_term_revisions` have database triggers blocking destructive mutation.
5. **Pluggable Adapters:** `MatchingProvider` (`src/lib/matching/engine.ts`) and `sendEmail` (`src/lib/email/provider.ts`) decouple core workflows from optional third-party providers.
6. **Zero Secret Exposure:** `SUPABASE_SERVICE_ROLE_KEY` is restricted exclusively to `src/lib/supabase/server.ts` guarded by `import "server-only"`.
