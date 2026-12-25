# Google Cloud Platform Blueprint (Mumbai `asia-south1`)

> **Status: BLUEPRINT ONLY — NO PAID GCP RESOURCES PROVISIONED**
> Currently live on Cloudflare Workers Free (`placement: aws:ap-south-1`) + Supabase Free (`ap-south-1`). Google Cloud Console currently holds only the **free, no-billing** OAuth project `vestrio` (`exalted-cell-518614-h8`).

## 1. Target Traffic Architecture

```text
CLIENTS (Web / PWA / Future Kotlin & Swift)
  ↓
DNS + External Application Load Balancer (HTTPS Termination)
  ↓
Cloud Armor (WAF, OWASP CRS, Rate Limiting) + Cloud CDN (Public Static Only)
  ↓
Cloud Run (`asia-south1` Mumbai): web | api | worker | realtime (optional)
  ↓
Memorystore Redis  |  Cloud SQL PostgreSQL (private VPC)  |  Cloud Storage (private)
  ↓
Pub/Sub (domain events) + Cloud Tasks (retryable/scheduled jobs)
```

## 2. Provisioning Blueprint

Terraform definitions live under `infrastructure/terraform/` (never applied automatically):
- `Cloud Run` services with non-root containers (`Dockerfile`), `max_instance_count` capped to protect Cloud SQL connection budget.
- `Cloud SQL PostgreSQL` in `asia-south1` with private IP networking, automated backups, and PITR.
- `Cloud Storage` private bucket in `asia-south1` with Uniform Bucket-Level Access and signed URLs.
- `Pub/Sub` + dead-letter topics for domain events.
- `Cloud Logging` regional log bucket in `asia-south1` configured with 180–365 day retention for CERT-In / DPDP readiness.
- `Secret Manager` for runtime secrets (injected via workload identity service accounts, never committed).

## 3. Data Residency & Regional Caveats

Do **not** assume every Google Cloud product stays inside Mumbai (`asia-south1`):
- **Cloud Logging default `_Default` / `_Required` buckets:** Verify explicitly that log sinks route to an `asia-south1` regional bucket (configured in Terraform blueprint) rather than `global`.
- **Cloud Armor / Cloud CDN / Global ALB:** Edge PoPs terminate TLS globally; confirm compliance documentation for transient routing.
- **BigQuery:** Explicitly select dataset location `asia-south1` when enabled.
- **Backups:** Verify backup storage location matches India region where required by law or enterprise contracts.
- **Support & Diagnostics:** Confirm subprocessor locations with legal counsel prior to public launch.

## 4. Setup Prerequisites (Only When Approving Paid Migration)

1. Install Google Cloud SDK (`gcloud`) and Terraform (`>= 1.8`).
2. Create dedicated GCP projects for `staging` and `production` (separate IAM boundaries).
3. Link billing with budget alerts (e.g., 50%, 80%, 100%).
4. Authenticate via Workload Identity Federation from GitHub Actions — never long-lived JSON keys.
