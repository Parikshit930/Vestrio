# Testing Guide — Vestrio

## Automated Test Layers

1. **Unit Tests (`tests/unit/*.test.ts`)** — Vitest tests covering the deterministic matching engine and Zod v4 validation schemas.
   ```bash
   npm run test
   ```
2. **Security Control Tests (`tests/security/*.test.ts`)** — Vitest tests covering open-redirect blocking, HTTPS/GitHub URL validation, filename sanitization, SVG/executable upload rejection, magic-byte spoofing rejection, production CSP nonce hardening, secret log redaction, and rate limiting.
3. **End-to-End & Accessibility Tests (`tests/e2e/*.spec.ts`)** — Playwright + `@axe-core/playwright` checking landing rendering, zero placeholder `href="#"` links, protected route redirects to `/login`, `/api/v1/health` non-leakage, unauthenticated API mutation rejection, all public routes, and WCAG critical/serious a11y checks on Desktop Chrome & Pixel 7 Mobile.
   ```bash
   npx playwright install chromium
   npm run test:e2e
   ```

## Multi-Account RLS Verification Checklist (run once Supabase is linked)
Create two isolated test accounts (User A, User B) in a **staging/test** Supabase project and verify:
- [ ] User B cannot SELECT User A's `profile_private` row.
- [ ] User B cannot SELECT User A's `startup_private_details` when `is_details_public = false`.
- [ ] User B cannot INSERT/UPDATE `user_roles` to grant themselves `admin`.
- [ ] User B cannot read or send messages in a conversation where User B is not in `conversation_members`.
- [ ] User B cannot read/create/delete tasks inside User A's workspace.
- [ ] Non-admin users receive `403 Forbidden` on `/api/v1/admin/overview` and `/api/v1/admin/moderation`.
- [ ] Admin users without AAL2 MFA receive `403 Forbidden` when `REQUIRE_ADMIN_MFA=true`.
- [ ] `UPDATE`/`DELETE` on `admin_audit_logs` and `consent_records` raise append-only trigger exceptions.
