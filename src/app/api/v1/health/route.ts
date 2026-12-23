import { apiOk } from "@/lib/api/response";
import { brandConfig } from "@/lib/config/brand";
import { isSupabaseConfigured } from "@/lib/config/env";
import { getEmailProviderStatus } from "@/lib/email/provider";

export const dynamic = "force-dynamic";

/**
 * Public Health Endpoint (exposes NO secrets, keys, or PII).
 */
export async function GET() {
  const email = getEmailProviderStatus();
  return apiOk({
    status: "ok",
    service: brandConfig.name.toLowerCase(),
    apiVersion: "v1",
    timestamp: new Date().toISOString(),
    readiness: {
      supabaseConfigured: isSupabaseConfigured(),
      emailProviderConfigured: email.configured,
      distributedRateLimitConfigured: Boolean(
        process.env.RATE_LIMIT_REDIS_REST_URL && process.env.RATE_LIMIT_REDIS_REST_TOKEN,
      ),
      billingEnabled: process.env.ENABLE_BILLING === "true",
      externalAiMatchingEnabled: process.env.ENABLE_EXTERNAL_AI_MATCHING === "true",
    },
  });
}
