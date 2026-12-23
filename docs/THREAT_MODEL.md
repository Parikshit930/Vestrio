# Threat Model (STRIDE) — Vestrio

| Threat | Category | Asset at Risk | Control Implemented | Residual Risk / Follow-up |
| --- | --- | --- | --- | --- |
| Horizontal privilege escalation (IDOR/BOLA) | Elevation / Info Disclosure | Other users' startups, messages, workspaces | Server ownership checks + RLS on every table | Requires multi-account live RLS test once Supabase project is linked |
| Vertical privilege escalation to Admin | Elevation | Admin console, user roles, moderation | `user_roles` read-only via client RLS; `requireRoles` + AAL2 MFA check | Bootstrap Super Admin via trusted SQL only |
| Open redirect on OAuth callback | Spoofing | User session / phishing | `sanitizeRedirectPath` allowlists strict relative paths | Also configure exact Redirect URLs in Supabase Dashboard |
| Malicious file upload (SVG XSS / disguised EXE) | Tampering / XSS | Browser execution, storage abuse | Magic-byte validation, extension allowlist, SVG/HTML blocked, private buckets | Add AV scanning worker before serving untrusted docs at scale |
| Cross-user message snooping | Info Disclosure | Private conversations | `is_conversation_member()` RLS + API membership check + no admin read by default | Realtime filter checks live with Supabase |
| Secret leakage in logs or client bundle | Info Disclosure | Service role key, tokens | `import "server-only"`, `redactObject()`, no secrets in `NEXT_PUBLIC_*` | Configure Cloud Secret Manager & run Gitleaks in CI |
| Brute-force / API flooding | DoS | API routes, auth callback | `enforceRateLimit()` distributed Redis REST adapter | Provision Upstash Redis before multi-instance Cloud Run launch |
| Silent alteration of agreed compensation terms | Repudiation | Co-founder agreements | `team_term_revisions` append-only table with member acknowledgement timestamp | Legal counsel to advise on off-platform binding agreements |
