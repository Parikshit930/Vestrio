import { NextResponse } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/config/env";
import { isChatEncryptionEnabled } from "@/lib/security/chat-crypto";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

/**
 * Load-Balancer Readiness Probe (`/api/v1/health/ready`).
 * Returns HTTP 200 when core upstream dependencies are configured & reachable,
 * or HTTP 503 when degraded so a multi-origin load balancer can fail over.
 * Exposes NO secrets, keys, tokens, or PII.
 */
async function evaluateReadiness() {
  const env = getPublicSupabaseEnv();
  const startedAt = Date.now();
  let supabaseReachable = false;

  if (env.configured) {
    try {
      const res = await fetch(`${env.url}/auth/v1/health`, {
        method: "GET",
        headers: { apikey: env.anonKey },
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });
      supabaseReachable = res.ok;
    } catch {
      supabaseReachable = false;
    }
  }

  const ready = env.configured && supabaseReachable;
  return {
    ready,
    status: ready ? "ready" : "degraded",
    latencyMs: Date.now() - startedAt,
    checks: {
      supabaseConfigured: env.configured,
      supabaseReachable,
      chatEncryptionConfigured: isChatEncryptionEnabled(),
    },
  };
}

export async function GET() {
  const report = await evaluateReadiness();
  return NextResponse.json(
    {
      ok: report.ready,
      data: {
        ...report,
        timestamp: new Date().toISOString(),
      },
    },
    { status: report.ready ? 200 : 503, headers: NO_STORE_HEADERS },
  );
}

export async function HEAD() {
  const report = await evaluateReadiness();
  return new NextResponse(null, {
    status: report.ready ? 200 : 503,
    headers: NO_STORE_HEADERS,
  });
}
