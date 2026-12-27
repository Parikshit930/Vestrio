# Vestrio Load Balancing & Health Probes

## What is active right now ($0 free tier)

- **Global Anycast Edge Distribution (Cloudflare Workers):** Incoming requests automatically route to the nearest Cloudflare edge POP across 300+ cities with no single server bottleneck.
- **Regional Smart Placement (`aws:ap-south-1`):** Configured in [wrangler.jsonc](../../wrangler.jsonc) so backend execution runs close to Supabase PostgreSQL in Mumbai (`ap-south-1`), minimizing round-trip latency (`Cf-Placement: remote-BOM`).
- **Liveness Probe:** `GET` / `HEAD` [`/api/v1/health`](../../src/app/api/v1/health/route.ts) — returns `200` with `Cache-Control: no-store` and safe readiness flags (no secrets or PII).
- **Readiness / Failover Probe:** `GET` / `HEAD` [`/api/v1/health/ready`](../../src/app/api/v1/health/ready/route.ts) — verifies Supabase configuration and reachability (`auth/v1/health`, 2.5s timeout). Returns `200` when healthy or `503` when degraded so an upstream load balancer can remove an unhealthy origin.

## Optional multi-origin load balancing (when scaling beyond $0 free tier)

> Paid products are **not** enabled automatically.

1. **Cloudflare Load Balancing** (custom domain required, paid add-on):
   - **Monitor:** `HTTPS GET /api/v1/health/ready`, expected status `200`, interval `60s`, timeout `5s`, retries `2`.
   - **Pool:** Primary Worker origin (`vestrio.parikshit930.workers.dev`) + optional secondary region / standby origin.
   - **Steering:** Geo/proximity or dynamic latency steering with automatic failover on `503`.
2. **Google Cloud External Application Load Balancer (Blueprint):**
   - Ready as unapplied Terraform in [infrastructure/terraform/load-balancer.tf](../terraform/load-balancer.tf) alongside [main.tf](../terraform/main.tf) for future migration to Cloud Run Mumbai (`asia-south1`) + Cloud Armor.
