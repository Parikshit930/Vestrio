# Performance & Scalability Architecture — Vestrio

> **Honest Benchmark Statement:** No high-volume load tests have been executed against staging or production yet. All RPS figures below are **capacity models and engineering targets**, not verified benchmark claims.

## 1. Current Live Performance Design ($0 Free Stack)

1. **Edge Placement (`wrangler.jsonc`):** Cloudflare Workers runs with `placement.region: "aws:ap-south-1"` (verified `Cf-Placement: remote-BOM`), placing server compute next to Supabase Mumbai (`ap-south-1`).
2. **Cookie Fast-Path Auth:** Anonymous requests to public routes skip redundant Supabase Auth round-trips when no auth cookie exists.
3. **120fps GPU-Composited UI (`src/app/globals.css`):**
   - Wave ribbons, pinwheel loader, progress indicators, and floating panels animate exclusively via `transform` and `opacity` (off main thread, zero SVG path morphing during continuous motion).
   - Glass surfaces keep `backdrop-filter: blur(12px)` bounded to avoid mobile GPU stall.
   - `prefers-reduced-motion` disables ambient loops and shortens transition durations globally.
4. **Static Asset Immutability:** Service worker caches only `/_next/static/*`, `/icons/*`, and static media/fonts; dynamic `/api/*` and private routes are never cached.
5. **Observability:** Cloudflare Workers observability traces enabled at `head_sampling_rate: 0.1` (`wrangler.jsonc`).

## 2. Three-Layer Caching Strategy

| Layer | What Is Cached | What Is NEVER Cached | Failure Behavior |
| --- | --- | --- | --- |
| **L1: Edge / CDN** | Immutable JS/CSS bundles, fonts, icons, public marketing assets | Auth cookies, `/dashboard`, `/messages`, `/workspaces`, `/api/v1/me` | Origin fallback |
| **L2: Redis (Planned / Optional)** | Public skill taxonomy, hot startup summaries, discovery pages, match cache, rate-limit counters, ephemeral presence/typing | Private messages, credentials, confidential `startup_private_details` | Safe cache bypass with bounded fallback + `2.5s` timeout |
| **L3: PostgreSQL (`ap-south-1`)** | Authoritative source of truth for all transactional and RLS-isolated data | Unbounded full-table scans | Connection limits, statement timeouts, indexes |

## 3. Scaling Ladder (Modeled — Requires k6 Validation)

Remember the key unit distinction:
- **100,000 requests/minute ≈ 1,667 requests/second**
- **100,000 requests/second = 6,000,000 requests/minute**

| Target RPS | Workload Profile | Recommended Architecture | Key Bottleneck to Watch |
| --- | --- | --- | --- |
| **100 RPS** | Early beta (mostly reads) | Current Cloudflare Workers + Supabase (`ap-south-1`) + Upstash Redis RL | Free-tier daily quota (100k req/day ≈ 1.15 RPS avg) |
| **500 RPS** | Growing India launch | Paid Workers or Cloud Run (2–6 instances) + Supabase Pro / Cloud SQL small + Redis | Uncached DB reads & search queries |
| **1,000 RPS** | Active growth | Cloud Run + Cloud CDN + Memorystore Redis + PgBouncer/pooling + read replica | Connection pool saturation & write lock contention |
| **1,667 RPS** (~100k RPM) | Major milestone | Multi-instance Cloud Run (Mumbai) + aggressive L1/L2 caching (≥80% read hit rate) + read replica + async workers | Tail latency (p99), search indexing lag |
| **5,000 RPS** | High scale | Dedicated Search (OpenSearch) + partitioned hot event tables + WebSocket gateway tier + 2+ read replicas | Primary write throughput, Redis memory/PubSub fanout |
| **10,000 RPS** | Large platform | Regional Cloud Load Balancer + tuned Cloud Armor + AlloyDB/scaled Postgres read pools + dedicated realtime cluster | Cross-AZ latency, egress cost, hot-row contention |
| **100,000 RPS** (6M RPM) | Separate future architecture study | Multi-region edge compute, CDN ≥95% cache hit for public reads, sharded/distributed DB (e.g., Spanner/Citus), dedicated event bus & regional WS fleet | Global consistency, cost, operational SRE staffing |

## 4. Target SLOs (Initial Beta Goals — Refine After Measurement)

- Availability: `99.5%` (closed beta) → `99.9%` (paid production tier)
- Cached public read p95 latency: `< 120 ms` (India)
- Authenticated API p95 latency: `< 400 ms`
- Server 5xx error rate: `< 0.5%`
- Realtime message fan-out (p95): `< 300 ms`
