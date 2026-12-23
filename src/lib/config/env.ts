/**
 * Public Supabase environment validation (safe to reference in browser/server).
 * Returns null values cleanly when unconfigured so the app renders helpful
 * setup guidance rather than crashing or using fake credentials.
 */
export interface PublicSupabaseEnv {
  url: string;
  anonKey: string;
  configured: true;
}

export interface UnconfiguredSupabaseEnv {
  url: null;
  anonKey: null;
  configured: false;
}

export function getPublicSupabaseEnv(): PublicSupabaseEnv | UnconfiguredSupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

  const isPlaceholder =
    !url ||
    !anonKey ||
    url.includes("YOUR_PROJECT_REF") ||
    anonKey.includes("YOUR_SUPABASE_");

  if (isPlaceholder) {
    return { url: null, anonKey: null, configured: false };
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
      return { url: null, anonKey: null, configured: false };
    }
    return { url: parsed.origin, anonKey, configured: true };
  } catch {
    return { url: null, anonKey: null, configured: false };
  }
}

export function isSupabaseConfigured(): boolean {
  return getPublicSupabaseEnv().configured;
}
