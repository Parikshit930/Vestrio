import { NextResponse } from "next/server";
import { apiOk } from "@/lib/api/response";
import { brandConfig } from "@/lib/config/brand";
import { isSupabaseConfigured } from "@/lib/config/env";
import { getEmailProviderStatus } from "@/lib/email/provider";
import { isChatEncryptionEnabled } from "@/lib/security/chat-crypto";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

/**
 * Public Liveness / Health Endpoint (exposes NO secrets, keys, or PII).
 * Compatible with Cloudflare Load Balancing, GCP Load Balancer, and uptime probes.
 */
export async function GET() {
  const email = getEmailProviderStatus();
  const res = apiOk({
    status: "ok",
    service: brandConfig.name.toLowerCase(),
    apiVersion: "v1",
    timestamp: new Date().toISOString(),
    readiness: {
      supabaseConfigured: isSupabaseConfigured(),
      chatEncryptionConfigured: isChatEncryptionEnabled(),
      emailProviderConfigured: email.configured,
      distributedRateLimitConfigured: Boolean(
        process.env.RATE_LIMIT_REDIS_REST_URL && process.env.RATE_LIMIT_REDIS_REST_TOKEN,
      ),
      billingEnabled: process.env.ENABLE_BILLING === "true",
      externalAiMatchingEnabled: process.env.ENABLE_EXTERNAL_AI_MATCHING === "true",
    },
  });
  for (const [k, v] of Object.entries(NO_STORE_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}

export function HEAD() {
  return new NextResponse(null, { status: 200, headers: NO_STORE_HEADERS });
}
