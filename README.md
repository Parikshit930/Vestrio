# Vestrio — Build Beyond Ideas.

Vestrio is a startup-building network connecting founders, developers, designers, marketers, and operators who want to form real teams and execute together.

> **Important:** Vestrio never seeds fake users, fake startup listings, or dummy metrics. All profiles, startups, applications, messages, and workspaces are created by real customers.

## Live Production Stack ($0 Closed Beta)

- **Live URL:** `https://vestrio.parikshit930.workers.dev`
- **Framework:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript (strict mode)
- **Theme & Entry Flow:** Graphite Carbon (`#071112`) × Glacier Teal (`#2DD4BF`) × Soft Mint (`#6EE7B7`), 120fps GPU-composited glass UI, animated Vestrio logo splash (`/`) → dedicated reel-style `/login` → `/` Home Page (public browsing also at `/home`)
- **Backend:** 30 versioned REST API Route Handlers under `/api/v1` (shared with future native Kotlin Android & Swift iOS apps — see [docs/openapi.yaml](docs/openapi.yaml))
- **Database, Auth, Realtime & Storage:** Supabase PostgreSQL (Mumbai `ap-south-1`, 10 migrations, 43 RLS-protected tables), `@supabase/ssr` with Google OAuth PKCE (`openid email profile` only) + Email/Password + OTP recovery
- **Hosting:** Cloudflare Workers Free (`@opennextjs/cloudflare`, `placement: "aws:ap-south-1"`)
- **Future Paid GCP Blueprint:** Non-billed reference blueprints under `infrastructure/terraform/`, `docker-compose.yml`, and `Dockerfile` (see [docs/COST_ESTIMATES.md](docs/COST_ESTIMATES.md))

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase credentials (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
3. Apply SQL migrations under `supabase/migrations/` in order, followed by `supabase/seed.sql` (reference taxonomy only — zero fake users or startups).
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
| `npm run cf:build` | Cloudflare Workers OpenNext build |
| `npm run build` | Production standalone build |
| `npm run verify` | Runs typecheck, lint, test, and build |

## Documentation Index

### Product & Architecture
- [PRD](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Architecture Decision Records (ADRs)](docs/ARCHITECTURE_DECISIONS.md)
- [Database Schema & RLS](docs/DATABASE_SCHEMA.md)
- [Database Indexes & Connection Budget](docs/DATABASE_INDEXES.md)
- [API Documentation](docs/API_DOCUMENTATION.md) & [OpenAPI Spec](docs/openapi.yaml)
- [PWA Architecture](docs/PWA.md)
- [Future Native Mobile Apps (Kotlin & Swift)](docs/FUTURE_MOBILE_APPS.md)

### Security, Privacy & Compliance
- [Security Architecture](docs/SECURITY_ARCHITECTURE.md)
- [API Security Matrix (OWASP API Top 10)](docs/API_SECURITY.md)
- [Threat Model](docs/THREAT_MODEL.md)
- [Security Audit Report](docs/SECURITY_AUDIT_REPORT.md)
- [Privacy & India Compliance](docs/PRIVACY_AND_COMPLIANCE.md)
- [Incident Response Plan](docs/INCIDENT_RESPONSE_PLAN.md)
- [Data Retention Policy](docs/DATA_RETENTION_POLICY.md)
- [Backup & Disaster Recovery](docs/BACKUP_RECOVERY.md)

### Cloud, Scaling, Costs & Setup
- [Supabase Setup](docs/SUPABASE_SETUP.md)
- [Google OAuth Setup](docs/GOOGLE_OAUTH_SETUP.md)
- [Firebase Auth Blueprint (Future Optional)](docs/FIREBASE_AUTH_SETUP.md)
- [Google Cloud Blueprint (`asia-south1`)](docs/GOOGLE_CLOUD_SETUP.md)
- [Environment Setup](docs/ENVIRONMENT_SETUP.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Performance & Scaling Strategy](docs/PERFORMANCE.md)
- [Load Test Results & k6 Script](docs/LOAD_TEST_RESULTS.md)
- [Infrastructure Cost Estimates](docs/COST_ESTIMATES.md)
- [Testing Guide](docs/TESTING_GUIDE.md)

## Disclaimer

Vestrio is currently in pre-launch closed-beta preparation. Legal policies are drafts pending review by qualified Indian legal counsel. No software can be guaranteed completely hack-proof or legally certified automatically.
