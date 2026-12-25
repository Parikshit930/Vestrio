# Load Test Results — Vestrio

> **Status: NOT YET EXECUTED**
> High-volume load tests have **not** been run against production (`https://vestrio.parikshit930.workers.dev`) or any staging environment. Never run stress/spike load tests against free-tier production without authorization and an isolated staging environment.

## Safe Test Script

A read-only baseline script is ready at [tests/load/k6-baseline.js](../tests/load/k6-baseline.js). It targets **only** non-destructive public endpoints (`/api/v1/health`, `/api/v1/skills`, `/api/v1/startups`, `/home`).

Example authorized staging run (requires `k6` installed locally):

```bash
k6 run -e BASE_URL=https://YOUR_STAGING_URL tests/load/k6-baseline.js
```

## Planned Benchmark Matrix (Staging Only)

| Suite | Pattern | Purpose | Status |
| --- | --- | --- | --- |
| Baseline Smoke | 5 VUs, 1 min | Validate error rate = 0% & cold-start latency | Pending staging |
| Normal Load | 50–100 RPS, 5 min | Measure p50/p95/p99 & DB CPU | Pending staging |
| Spike Test | 10 → 200 → 10 VUs | Verify rate limiting & graceful degradation | Pending staging |
| Soak Test | 30 VUs, 30 min | Detect memory leaks or pool exhaustion | Pending staging |
| Realtime WS Test | Separate socket benchmark | Measure concurrent chat connections & reconnects | Pending staging |

## Results Template (Fill After Running)

| Date | Env | Commit | RPS | Concurrent VUs | p50 | p95 | p99 | Error % | Cache Hit % | Bottlenecks & Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| _TBD_ | _staging_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _No run recorded yet_ |
