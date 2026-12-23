# Security Audit Report — Vestrio

**Audit Date:** 2026-12-23
**Baseline:** OWASP ASVS 5.0.0 (applicable Level 2 controls), OWASP Top 10, OWASP API Security Top 10

> **Honest Scope Statement:** Automated static analysis, dependency scanning, unit security tests, and code-level audits were executed locally against this repository. Live multi-account PostgreSQL RLS verification, DAST scanning (OWASP ZAP), and third-party penetration testing **must** be executed against a staging environment after Supabase and Google OAuth credentials are configured. No software is completely hack-proof or legally certified.

## Automated Checks Executed

| Check | Tool / Method | Result |
| --- | --- | --- |
| TypeScript strict mode (`strict`, `noUncheckedIndexedAccess`) | `npm run typecheck` | **PASS (0 errors)** |
| ESLint (`eslint-config-next` flat config, React 19 hooks) | `npm run lint` | **PASS (0 errors, 0 warnings)** |
| Unit & security control tests | `npm run test` (Vitest) | **PASS (18 / 18 tests)** |
| Production dependency vulnerability audit | `npm audit --omit=dev` | **PASS (0 vulnerabilities)** |
| Production build & route compilation | `npm run build` (Next.js 16.5.3 Turbopack) | **PASS** |
| Static dangerous-pattern scan | PowerShell AST/regex scan across `src/` | **PASS** (0 `href="#"`, 0 `dangerouslySetInnerHTML`, 0 `innerHTML`, 0 `eval`, 0 `new Function`, 0 hardcoded secrets) |
| Client-bundle secret leakage check | Checked all `"use client"` modules | **PASS** (no `service_role` client imports or secret reads; UI error wording tightened) |
| `localStorage` usage audit | Inspected all occurrences in `src/` | **PASS** (theme UI preference only — zero auth tokens in `localStorage`) |

## Findings Remediated During Audit

1. **[Low / Info Disclosure] Internal env var name in API error message (`src/app/api/v1/conversations/route.ts`):** Replaced explicit mention of `SUPABASE_SERVICE_ROLE_KEY` with generic support guidance.
2. **[Low / Info Disclosure] Internal env var name in Admin UI notice (`src/components/admin/admin-console.tsx`):** Updated wording to point to `docs/ENVIRONMENT_SETUP.md` instead of printing variable names in client bundles.
3. **[Low / Hardening] Log IP hash salt (`src/lib/security/audit.ts`):** Added dedicated `AUDIT_LOG_HASH_SALT` support ahead of the service-role slice fallback.
4. **[Code Quality / React 19] Cascading effect renders:** Replaced synchronous `setState` in `useEffect` across 8 components with async lifecycle-guarded fetches and `useSyncExternalStore` (`ThemeProvider`, `PwaProvider`).

## Outstanding External / Staging Verifications (Pending Credentials)

- [ ] Execute multi-account RLS matrix in [docs/TESTING_GUIDE.md](TESTING_GUIDE.md) against a real staging Supabase (`ap-south-1`) project.
- [ ] Run Playwright E2E + `axe-core` suite against live running server (`npm run test:e2e`).
- [ ] Run external tools when installed in CI/staging: `gitleaks`, `semgrep`, `trivy`, `osv-scanner`, and non-destructive OWASP ZAP Baseline scan on localhost/staging.
- [ ] Provision distributed Redis (`RATE_LIMIT_REDIS_REST_URL` / `RATE_LIMIT_REDIS_REST_TOKEN`) before multi-instance Cloud Run deployment.
- [ ] Complete formal Indian legal counsel review of draft Privacy Policy, Terms of Service, Community Guidelines, and intermediary classification.
