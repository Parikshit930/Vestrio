# API Documentation — Vestrio `/api/v1`

Full machine-readable specification: [docs/openapi.yaml](openapi.yaml)

## Standard Response Envelopes

Success:
```json
{ "ok": true, "data": {}, "meta": { "page": 1, "total": 0 } }
```

Error (internal stack traces and database internals are never exposed):
```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": "Human readable message" } }
```

## Security Guarantees Across Every Route
- Server-side session verification (`requireSession` / `requireRoles`)
- Explicit resource ownership checks (prevents IDOR/BOLA)
- Zod v4 input validation + bounded JSON body reads (`readJsonBody`)
- Rate limiting (`enforceRateLimit` with distributed Redis REST support)
- Private cache headers (`Cache-Control: no-store, private`)
- Strict `AAL2` MFA requirement on `/api/v1/admin/*` when `REQUIRE_ADMIN_MFA !== "false"`

## Mobile App Compatibility (Future Kotlin / Swift)
Native apps can authenticate via Supabase Auth SDK and call the exact same `/api/v1` endpoints with identical Zod contracts, UUID identifiers, and RLS rules.
