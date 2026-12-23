# Deployment Guide — Google Cloud Run (Mumbai / `asia-south1`)

> **Safety reminder:** Do not enable billing or deploy paid cloud services without explicit budget approval.

## Prerequisites
- Supabase project created in **Mumbai (`ap-south-1`)** with migrations and `seed.sql` applied.
- Google OAuth configured per [docs/GOOGLE_OAUTH_SETUP.md](GOOGLE_OAUTH_SETUP.md).
- Upstash Redis (or compatible REST Redis) provisioned for distributed rate limiting.
- Google Cloud CLI (`gcloud`) authenticated to your approved project.
- Secrets stored in **Google Cloud Secret Manager** (never baked into Docker images).

## Build & Push Container
```bash
export PROJECT_ID="YOUR_GCP_PROJECT_ID"
export REGION="asia-south1"
export IMAGE="asia-south1-docker.pkg.dev/${PROJECT_ID}/vestrio/web:latest"

docker build \
  --build-arg NEXT_PUBLIC_APP_NAME="Vestrio" \
  --build-arg NEXT_PUBLIC_APP_URL="https://YOUR_DOMAIN" \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_ANON_KEY" \
  -t "$IMAGE" .

docker push "$IMAGE"
```

## Deploy to Cloud Run
```bash
gcloud run deploy vestrio-web \
  --image="$IMAGE" \
  --region="$REGION" \
  --platform=managed \
  --allow-unauthenticated \
  --port=8080 \
  --set-env-vars="NODE_ENV=production,FORCE_SECURE_COOKIES=true,REQUIRE_ADMIN_MFA=true,SECURITY_LOG_RETENTION_DAYS=365,ALLOWED_APP_ORIGINS=https://YOUR_DOMAIN" \
  --set-secrets="SUPABASE_SERVICE_ROLE_KEY=vestrio-service-role:latest,RATE_LIMIT_REDIS_REST_URL=vestrio-rl-url:latest,RATE_LIMIT_REDIS_REST_TOKEN=vestrio-rl-token:latest"
```

## Post-Deploy Verification
1. Verify `GET https://YOUR_DOMAIN/api/v1/health` returns `200 OK` with zero secrets.
2. Verify HTTP security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`).
3. Confirm Cloud Run logging storage location, backups, and alert policies.
4. Optionally place Cloudflare in front for DNS/CDN/WAF after reviewing its data-processing locations.
