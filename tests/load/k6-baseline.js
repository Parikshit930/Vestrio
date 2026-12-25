import http from "k6/http";
import { check, sleep } from "k6";

/**
 * Vestrio Safe Read-Only Baseline Load Test (STAGING ONLY)
 * - Hits ONLY non-destructive public endpoints.
 * - Never run against production or free-tier quotas without explicit approval.
 *
 * Usage:
 *   k6 run -e BASE_URL=https://your-staging.example.com tests/load/k6-baseline.js
 */

const BASE_URL = (__ENV.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

export const options = {
  stages: [
    { duration: "15s", target: 5 },
    { duration: "30s", target: 10 },
    { duration: "15s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500", "p(99)<1000"],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/api/v1/health`);
  check(health, { "health 200": (r) => r.status === 200 });

  const skills = http.get(`${BASE_URL}/api/v1/skills`);
  check(skills, { "skills 200": (r) => r.status === 200 });

  const startups = http.get(`${BASE_URL}/api/v1/startups`);
  check(startups, { "startups 200": (r) => r.status === 200 });

  const home = http.get(`${BASE_URL}/home`);
  check(home, { "home 200": (r) => r.status === 200 });

  sleep(1);
}
