# Product Requirements Document (PRD) — Vestrio

## Vision & Tagline
**Build Beyond Ideas.** Vestrio is a startup team formation and collaboration platform connecting founders with developers, designers, marketers, and operators.

## Launch Markets
- **Primary:** India (students, independent builders, young professionals, early-stage founders).
- **Future:** International startup communities.
- **Brand configurability:** All brand strings live in `src/lib/config/brand.ts` and environment variables pending formal trademark and domain clearance.

## Core Modules Implemented
1. **Public Marketing Website** (`/`, `/about`, `/how-it-works`, `/pricing`, `/contact`, `/help`, `/guidelines`, `/privacy`, `/terms`) — Obsidian `#0B1020`, Electric Lime `#B7F36B`, Cloud White `#F5F7FA`, dark & light modes, zero dummy startups.
2. **Unified Google Authentication** (`/login`, `/auth/callback`) — Single `Continue with Google` PKCE flow requesting `openid email profile` only.
3. **Guided Onboarding** (`/onboarding`) — Intent selection, 18+ eligibility confirmation, skills/interests/availability/compensation, visibility, unbundled consent records.
4. **Founder Marketplace** (`/startups`, `/startups/new`, `/startups/[id]`) — Multi-step wizard separating public summary from RLS-protected confidential details.
5. **Builder Marketplace** (`/builders`) — Searchable, filterable directory honoring visibility and block lists.
6. **Explainable Deterministic Matching** (`/matches`, `GET /api/v1/matches`) — Transparent weighted breakdown (`deterministic-v1`), zero external AI calls, pluggable `MatchingProvider` interface for future adapters.
7. **Connections & Applications** (`/connections`, `/applications`) — Duplicate-prevented requests, block enforcement, automatic workspace membership on acceptance.
8. **Private Realtime Messaging** (`/messages`) — Supabase Realtime threads strictly scoped to conversation members.
9. **Team Workspaces** (`/workspaces`, `/workspaces/[id]`) — 5-column Kanban board, milestones, announcements, team directory, activity feed, immutable `team_term_revisions`.
10. **Notifications** (`/notifications`) — In-app unread counter & read states; email provider adapter stays disabled until configured.
11. **Trust, Safety, Privacy & Admin Console** (`/settings`, `/admin`) — Blocking, reporting with SLA deadlines, DPDP JSON export, privacy requests, 30-day account deletion grace period, AAL2 MFA-enforced admin moderation with append-only audit logs.
12. **PWA Shell** (`src/app/manifest.ts`, `public/sw.js`, `public/offline.html`) — Static public caching only; private routes never cached; cache cleared on logout.

## Explicit Non-Goals (v1)
- No real payment checkout, escrow, investments, or equity transfers.
- No fake users, dummy startups, or fabricated metrics.
- No external AI API calls on private messages or confidential startup ideas.
- No AI-generated media publishing.
- No separate native mobile backend (shared `/api/v1` + OpenAPI spec instead).
