# Vestrio — Build Beyond Ideas.

Vestrio is a startup-building network connecting founders, developers, designers, marketers, and operators who want to form real teams and execute together.

> **Important:** Vestrio never seeds fake users, fake startup listings, or dummy metrics. All profiles, startups, applications, messages, and workspaces are created by real customers.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, Radix UI primitives, Lucide icons, Motion for React
- **Validation:** Zod v4 + React Hook Form
- **Backend:** Versioned REST API Route Handlers under `/api/v1` (shared with future native Android Kotlin & iOS Swift apps — see [docs/openapi.yaml](docs/openapi.yaml))
- **Database, Auth, Realtime & Storage:** Supabase PostgreSQL (target region: Mumbai `ap-south-1`), `@supabase/ssr` with Google OAuth PKCE (`openid email profile` only), PostgreSQL Row Level Security (RLS) on every user-facing table
- **Hosting Target:** Google Cloud Run (Mumbai `asia-south1`) with production multi-stage `Dockerfile`
- **Testing:** Vitest, Playwright, `@axe-core/playwright`

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase project credentials (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
3. Apply SQL migrations under `supabase/migrations/` in order, followed by the reference taxonomy `supabase/seed.sql` (contains **only** skills, draft policy versions, feature flags, and planned tier metadata — zero fake users or startups).
4. Configure Google OAuth inside Supabase Auth following [docs/GOOGLE_OAUTH_SETUP.md](docs/GOOGLE_OAUTH_SETUP.md).
5. Run locally:
   ```bash
   npm run dev
   ```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run typecheck` | Strict TypeScript checking (`tsc --noEmit`) |
| `npm run lint` | ESLint (`eslint-config-next` flat config) |
| `npm run test` | Vitest unit & security control tests |
| `npm run test:e2e` | Playwright E2E + axe-core accessibility tests |
| `npm run audit:deps` | Production dependency vulnerability audit |
| `npm run build` | Production standalone build |
| `npm run verify` | Runs typecheck, lint, test, and build |

## Documentation Index

- [PRD](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema & RLS](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md) & [OpenAPI Spec](docs/openapi.yaml)
- [Supabase Setup](docs/SUPABASE_SETUP.md)
- [Google OAuth Setup](docs/GOOGLE_OAUTH_SETUP.md)
- [Environment Setup](docs/ENVIRONMENT_SETUP.md)
- [Security Architecture](docs/SECURITY_ARCHITECTURE.md)
- [Threat Model](docs/THREAT_MODEL.md)
- [Security Audit Report](docs/SECURITY_AUDIT_REPORT.md)
- [Privacy & India Compliance](docs/PRIVACY_AND_COMPLIANCE.md)
- [Incident Response Plan](docs/INCIDENT_RESPONSE_PLAN.md)
- [Data Retention Policy](docs/DATA_RETENTION_POLICY.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Testing Guide](docs/TESTING_GUIDE.md)

## Disclaimer

Vestrio is currently in pre-launch closed-beta preparation. Legal policies are drafts pending review by qualified Indian legal counsel. No software can be guaranteed completely hack-proof or legally certified automatically.
