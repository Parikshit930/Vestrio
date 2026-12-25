# Architecture Decision Records (ADRs) — Vestrio

Every major architectural choice for Vestrio is tracked here with context, trade-offs, and revisit triggers.

## ADR-001: Keep Modular Next.js + Supabase Mumbai + Cloudflare Workers Free ($0 Baseline)

- **Status:** Accepted (Active in Production at `https://vestrio.parikshit930.workers.dev`)
- **Context:** Vestrio is in pre-launch / closed beta with a strict **$0 initial infrastructure budget**, requiring Mumbai-adjacent latency, real PostgreSQL RLS, Google OAuth, Email/Password + OTP recovery, Realtime messaging, and private Storage.
- **Decision:** Keep the modular monolith built on **Next.js 16.5.3 App Router** (`/api/v1/*` Route Handlers), **Supabase PostgreSQL (`ap-south-1`, Mumbai)**, and **Cloudflare Workers Free** (`@opennextjs/cloudflare`, `placement: "aws:ap-south-1"`).
- **Alternatives Considered:**
  - *Full GCP monorepo (NestJS + Fastify + Drizzle + Firebase Auth + Cloud SQL + Memorystore + External ALB + Cloud Armor):* Offers granular IAM and enterprise scaling controls, but introduces ~$40–$200+/month minimum fixed cost with no free tier for Cloud SQL, Memorystore, or External ALB/Cloud Armor.
  - *Microservices:* Premature operational overhead before traffic or team size justifies distributed transactions.
- **Revisit Trigger:** Re-evaluate migrating the API/data plane to the GCP blueprint (`infrastructure/terraform/`) when sustained traffic exceeds free-tier ceilings, custom compliance mandates dedicated VPC/Cloud SQL, or dedicated backend engineers join.

## ADR-002: Theme & Entry Flow — Graphite Carbon × Glacier Teal

- **Status:** Accepted
- **Context:** Initial design drafts used Obsidian (`#0B1020`) × Electric Lime (`#B7F36B`). Product owner selected a refined, lower-glare precision palette paired with a cinematic logo entry flow.
- **Decision:** Use **Graphite Carbon (`#071112`)**, **Glacier Teal (`#2DD4BF`)**, **Soft Mint (`#6EE7B7`)**, and **Light Slate (`#F1F6F6`)** with dark/light mode parity and GPU-composited (`transform`/`opacity`) glass UI.
  - Signed-out visitors at `/` see the animated Vestrio logo landing intro (`VestrioLogoSplash`), which transitions into the dedicated `/login` page (with reel-matched envelope → 6-digit OTP → 6-petal pinwheel animations).
  - Public browsing remains directly accessible at `/home` with zero splash loop.
  - Signed-in visitors at `/` land straight on the full authenticated Home Page.

## ADR-003: Zero Dummy Data & Split Public/Private Tables

- **Status:** Accepted
- **Context:** Product policy prohibits fabricated profiles, startups, or metrics in production. Confidential startup ideas must never leak through discovery queries.
- **Decision:** Reference seed data (`supabase/seed.sql`) contains only taxonomy (40 skills, 4 draft policy versions, 6 feature flags, 3 inactive planned tiers). Startup summaries (`startups`) and confidential briefs (`startup_private_details`) live in separate tables protected by PostgreSQL Row Level Security (RLS).

## ADR-004: Safe RLS Helper Functions & Split Anon/Authenticated Policies

- **Status:** Accepted (Migrations `0007`–`0009`)
- **Context:** Revoking `EXECUTE` on `SECURITY DEFINER` helpers from `anon` caused `403` errors on public catalog SELECT policies, and self-referencing policies on `profiles` caused PostgreSQL `42P17` infinite recursion.
- **Decision:**
  - Always split policies referencing `SECURITY DEFINER` helpers into pure boolean `TO anon` policies and helper-checked `TO authenticated` policies.
  - Route self-row status checks through `public.get_my_account_status()` (`SECURITY DEFINER`, `SET search_path = ''`, revoked from `PUBLIC`/`anon`, granted to `authenticated`).

## ADR-005: Deterministic Explainable Matching First (No Mandatory Paid AI)

- **Status:** Accepted
- **Context:** Paid LLM APIs add cost, latency, privacy risks, and opaque ranking.
- **Decision:** Ship a deterministic weighted scoring engine (`src/lib/matching/`) scoring skill overlap (40%), availability (18%), industry (14%), work arrangement (10%), compensation (10%), and experience fit (8%). Keep `ENABLE_EXTERNAL_AI_MATCHING=false` behind a future provider interface so private messages and ideas never leave Vestrio without explicit consent and legal basis.

## ADR-006: Versioned `/api/v1` Contract for Future Native Apps

- **Status:** Accepted
- **Context:** Planned Kotlin (Android) and Swift (iOS) apps must share one backend, database, and authorization model.
- **Decision:** Expose all mutations and reads via `/api/v1/*` with Zod schemas, unified JSON response envelopes, cursor/paginated responses, and [openapi.yaml](openapi.yaml) as the shared contract.

## ADR-007: Distributed Rate Limiting with Bounded Fallback

- **Status:** Accepted (Awaiting Redis Credentials for Multi-Instance Production)
- **Decision:** `src/lib/security/rate-limit.ts` supports Upstash Redis REST pipelines for distributed multi-instance limits, with optional per-user scoping (`u:${userId}`) so accounts behind shared campus/office NAT IPs do not throttle one another. Local in-memory fallback is capped at `10,000` keys to prevent memory exhaustion.

## ADR-008: Safe Service Worker Caching Policy

- **Status:** Accepted
- **Decision:** `public/sw.js` caches only static immutable assets (`/_next/static/`, `/icons/`, images/fonts) and `/offline.html`. Private, auth, and API paths are strictly excluded, and logout broadcasts `CLEAR_CACHES`.
