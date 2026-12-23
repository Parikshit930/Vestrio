# Environment Variables Setup

Copy `.env.example` to `.env.local` for local development. Never commit `.env` or `.env.local`.

## Critical Separation
- **`NEXT_PUBLIC_*`:** Safe for client bundle (brand name, app URL, Supabase URL, Supabase anon/publishable key).
- **Server-only (no `NEXT_PUBLIC_` prefix):** `SUPABASE_SERVICE_ROLE_KEY`, `RATE_LIMIT_REDIS_REST_TOKEN`, `RESEND_API_KEY`, `VAPID_PRIVATE_KEY`, `BOOTSTRAP_ADMIN_EMAILS`.

## Production Secret Storage
On Google Cloud Run, store all server-only secrets in **Google Cloud Secret Manager** and mount them as environment variables with least-privilege IAM.

## Rate Limiting
Configure `RATE_LIMIT_REDIS_REST_URL` and `RATE_LIMIT_REDIS_REST_TOKEN` (Upstash Redis REST or compatible) before running multiple Cloud Run instances. When unset, the app uses a clearly logged single-instance fallback strictly for local development.
