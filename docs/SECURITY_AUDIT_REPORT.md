# Security Audit Report — Vestrio

**Last Updated:** 2026-12-25
**Baseline:** OWASP ASVS 5.0.0 (applicable Level 2 controls), OWASP Top 10, OWASP API Security Top 10 (see [API_SECURITY.md](API_SECURITY.md))

> **Honest Scope Statement:** Automated static analysis, dependency scanning, unit security tests, and code-level audits were executed locally against this repository. Live multi-account PostgreSQL RLS verification, DAST scanning (OWASP ZAP), k6 load testing, and third-party penetration testing remain pending against an isolated staging environment. No software is completely hack-proof or legally certified.

## Automated Checks Executed

| Check | Tool / Method | Result |
| --- | --- | --- |
| TypeScript strict mode (`strict`, `noUncheckedIndexedAccess`) | `npm run typecheck` | **PASS (0 errors)** |
| ESLint (`eslint-config-next` flat config, React 19 hooks) | `npm run lint` | **PASS (0 errors, 0 warnings)** |
| Unit & security control tests | `npm run test` (Vitest) | **PASS (19 / 19 tests)** |
| Production dependency vulnerability audit (2026-12-25) | `npm audit --omit=dev` | **4 MODERATE (0 High / 0 Critical)** — see note below |
| Cloudflare Workers production build & deploy | OpenNext + Wrangler (`71a3b91`) | **PASS** (live `/`, `/home`, `/login` return HTTP 200) |
| Live HTTP security headers | Verified against `vestrio.parikshit930.workers.dev` | **PASS** (per-request nonce CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, COOP, CORP, Permissions-Policy) |
| Static dangerous-pattern scan | Regex scan across `src/` | **PASS** (0 `href="#"`, 0 `dangerouslySetInnerHTML`, 0 `eval`, 0 hardcoded secrets) |
| `localStorage` usage audit | Inspected all occurrences in `src/` | **PASS** (theme UI preference only — zero auth tokens in `localStorage`) |

## Known Open Dependency Advisory (Accepted Temporarily — Tracked)

- **GHSA-6jpm-p5cq-9q44 (`terser` 5.0.0–5.51.2, Moderate):** Transitive build-tool dependency via `@opennextjs/cloudflare` → `@opennextjs/aws` → `@node-minify/terser`.
  - **Impact:** Build-time input sourcemap `sourcesContent` leakage risk if unguarded sourcemaps are publicly served.
  - **Mitigation:** Do **not** run `npm audit fix --force` (would downgrade `@opennextjs/cloudflare` to breaking `0.2.1`). Sourcemaps are uploaded privately to Cloudflare observability only (`upload_source_maps: true` inside `wrangler.jsonc`), not published in public client assets.
  - **Action:** Monitor `@opennextjs/cloudflare` / `@node-minify/terser` for an upstream patched release and upgrade once available.

## Findings Remediated Across Audits

1. **[High / Functional+RLS]** Split anon/authenticated SELECT policies (Migration `0008`) after revoking `anon` execute on `SECURITY DEFINER` helpers (Migration `0007`).
2. **[High / RLS Recursion]** Eliminated `42P17` infinite recursion in `profiles_update_self` via `public.get_my_account_status()` (Migration `0009`).
3. **[Medium / Multi-Account Integrity]** Added unique partial index `idx_unique_general_application` and case-insensitive `idx_profiles_lower_username` (Migration `0010`), collision-safe default onboarding usernames, friendly `409` messages in `mapDatabaseError()`, and optional per-user rate-limit scoping.
4. **[Low / Info Disclosure]** Removed literal internal env var names from `conversations/route.ts` error text and `admin-console.tsx` UI notice.
5. **[Low / Hardening]** Added `AUDIT_LOG_HASH_SALT` ahead of fallback in `src/lib/security/audit.ts` and `scope: "local"` on logout so signing out one device doesn't disrupt other sessions.

## Status Matrix (Honest Release Readiness)

- **Implemented & Live-Tested:** Animated logo intro (`/`), public home (`/home`), reel-style `/login` (Google OAuth + Email/Password + OTP UI), onboarding, marketplace APIs/UI, RLS across 43 tables, Cloudflare Workers deployment (`placement: aws:ap-south-1`), security headers, PWA manifest & safe SW.
- **Implemented & Awaiting Credentials / Secrets:** `SUPABASE_SERVICE_ROLE_KEY` Worker secret (notifications, 1:1 conversation creation, admin aggregates), custom SMTP in Supabase Auth (for scaling signup & 6-digit OTP emails), optional Upstash Redis (`RATE_LIMIT_REDIS_REST_URL` / `TOKEN`).
- **Implemented & Awaiting External Config:** Publish Google OAuth consent screen from *Testing* to *Production* when opening to external users; add `{{ .Token }}` to Supabase Reset Password email template for 6-digit OTP codes alongside the link.
- **Blueprinted Only (Not Provisioned / Not Executed):** GCP Terraform (`infrastructure/terraform/`), `docker-compose.yml`, Firebase Auth migration guide, k6 load testing (`tests/load/k6-baseline.js`).
- **Requires Human Legal / Security Review:** Draft Indian legal policies & Grievance Officer details, multi-account staging RLS/BOLA test matrix, OWASP ZAP Baseline scan, and quarterly backup restore drill.
