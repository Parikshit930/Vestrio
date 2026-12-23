# Security Architecture — Vestrio

Security verification baseline: **OWASP ASVS 5.0.0** (targeting applicable Level 2 controls).

## Defense Layers

1. **Transport & HTTP Headers (`next.config.ts` + `src/proxy.ts`)**
   - Per-request cryptographic nonce-based `Content-Security-Policy` (no `'unsafe-eval'` in production, `object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`).
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` in production.
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, restrictive `Permissions-Policy`.
   - `Cache-Control: no-store, private` on all `/api/*` endpoints.

2. **Authentication (`@supabase/ssr` + Google OAuth PKCE)**
   - Minimal scopes: `openid email profile`.
   - HttpOnly, SameSite=Lax, Secure (production) session cookies — **zero manual `localStorage` tokens**.
   - Strict relative redirect sanitizer (`sanitizeRedirectPath`) blocks `//evil.com`, `/\evil.com`, control characters, and absolute URLs.
   - Mandatory **AAL2 MFA** check (`requireRoles`) for privileged admin endpoints when `REQUIRE_ADMIN_MFA !== "false"`.

3. **Authorization & Data Isolation**
   - Server-side `requireSession()` / `requireRoles()` + explicit resource ownership checks on every mutation.
   - PostgreSQL **Row Level Security (RLS)** enabled on **every** user-facing and operational table (`43` tables).
   - `SECURITY DEFINER` helpers strictly enforce `SET search_path = ''` and revoke execute from `PUBLIC`.
   - Confidential startup data isolated in `startup_private_details`.
   - Private conversations strictly restricted to `conversation_members` (not readable by admins by default).

4. **Input, Upload & API Hardening**
   - Zod v4 schemas on every API payload.
   - Bounded JSON body reads (`readJsonBody`).
   - Distributed Upstash-compatible Redis REST rate limiter (`src/lib/security/rate-limit.ts`).
   - Upload validator (`src/lib/security/uploads.ts`) checks extension allowlist, blocks `.exe`/`.svg`/`.html`/scripts, enforces MIME + magic-byte file signature checks, sanitizes filenames, enforces size limits, and stores files in **private** buckets served only via short-lived signed URLs.

5. **Auditability & Logging**
   - Append-only triggers (`prevent_mutation()`) protect `admin_audit_logs`, `consent_records`, and `team_term_revisions` from deletion/tampering.
   - `redactObject()` masks secrets, tokens, emails, and message bodies from logs.
   - IPs are SHA-256 salted hashes (`hashIdentifier`) in security events.
