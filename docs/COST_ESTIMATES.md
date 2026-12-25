# Infrastructure Cost Estimates — Vestrio

> **Note:** Prices are approximate public estimates (USD/month, pre-GST/taxes) and change frequently. Always verify current pricing in vendor calculators before enabling billing. **No paid infrastructure has been provisioned.**

## 1. Option A — Current Live Stack ($0/mo Closed Beta)

| Component | Service & Tier | Est. Monthly Cost | Key Free-Tier Limits & Caveats |
| --- | --- | --- | --- |
| Frontend + API | Cloudflare Workers Free (`placement: aws:ap-south-1`) | **$0** | 100k req/day, 10 ms CPU/req, 128 MB RAM; static assets free |
| Database / Auth / Storage / Realtime | Supabase Free (`ap-south-1`, Mumbai) | **$0** | 500 MB DB, 1 GB storage, 50k MAU; projects pause after inactivity; no PITR |
| Google OAuth | Google Cloud Console (`vestrio`, no billing) | **$0** | Free for OAuth sign-in; currently in *Testing* (must publish before open signup) |
| Rate Limiting (optional) | Upstash Redis Free | **$0** | Daily command cap; not yet provisioned |
| CI & Source Control | GitHub Actions Free + Repo | **$0** | Standard public/private minute limits |
| **Total** | | **$0 / mo** | Great for MVP/closed beta; **not** guaranteed unlimited lifetime free |

## 2. Option B — Low-Cost Growth Step ($30–$50/mo)

| Component | Service | Est. Monthly Cost | Why Upgrade |
| --- | --- | --- | --- |
| Web + API | Cloudflare Workers Paid | ~$5/mo | Higher request & CPU limits |
| Database + Auth | Supabase Pro (`ap-south-1`) | ~$25/mo | No auto-pause, 8 GB DB, daily backups, higher quotas |
| Rate Limit / Cache | Upstash Redis Pay-as-you-go | ~$0–$10/mo | Distributed multi-instance rate limiting & cache |
| Transactional Email | Resend / Postmark / SES | ~$0–$10/mo | Reliable signup & OTP recovery emails |

## 3. Option C — Full Google Cloud Blueprint (`infrastructure/terraform/`, Paid Only)

*Reference only — **not provisioned**. Do not apply Terraform without explicit budget approval.*

| Component (`asia-south1`, Mumbai) | Minimum Staging | Production Starting Point | Notes / Hidden Charges |
| --- | --- | --- | --- |
| Cloud Run (`web`, `api`, `worker`) | ~$5–$20/mo | ~$25–$80/mo | Scale-to-zero lowers idle cost; min-instances adds fixed charge |
| Cloud SQL for PostgreSQL | ~$10–$25/mo (`db-f1-micro` / small) | ~$60–$150+/mo (`db-custom-2-7680`+) | **No free tier**; HA doubles cost; PITR + storage billed separately |
| Memorystore for Redis | ~$30–$45/mo (Basic 1 GB) | ~$70–$140+/mo (Standard HA) | **No free tier** |
| External App Load Balancer + Cloud Armor | ~$18–$25/mo | ~$25–$60+/mo | Fixed forwarding rule + per-policy/request fees |
| Cloud Storage + Pub/Sub + Cloud Tasks | ~$1–$5/mo | ~$5–$25/mo | Low at early volume; watch egress |
| Cloud Logging (180–365 day retention) | ~$0–$10/mo | ~$10–$50+/mo | Check regional India bucket charges & ingestion volume |
| BigQuery / Secret Manager / KMS | ~$0–$5/mo | ~$5–$25/mo | Secret versions & active KMS keys incur monthly fee |
| **Estimated Total** | **~$65–$135 / mo** | **~$200–$530+ / mo** | Excludes egress spikes, NAT gateway, & k6 load-test runs |

## 4. Unexpected Charge Watchlist

- **Network Egress:** Large file downloads, media assets, or uncached API responses.
- **Database HA & PITR:** High Availability roughly doubles Cloud SQL compute cost.
- **Load Testing:** High-RPS k6 runs burn request/egress quotas and can spike autoscaling bills.
- **Logging Volume:** Verbose debug logging in production quickly inflates Cloud Logging ingestion/retention costs.
- **NAT / VPC Connectors:** Required for private Cloud SQL / Memorystore access from Cloud Run.
