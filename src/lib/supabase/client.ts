"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "@/lib/config/env";

export function createBrowserSupabaseClient() {
  const env = getPublicSupabaseEnv();
  if (!env.configured) {
    return null;
  }
  return createBrowserClient(env.url, env.anonKey);
}
