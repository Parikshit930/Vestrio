import { apiError, apiOk, enforceRateLimit } from "@/lib/api/response";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ServiceUnavailableError, mapDatabaseError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await enforceRateLimit(request, "skills_list", 120, 60);
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      throw new ServiceUnavailableError("Database is not configured yet.");
    }

    const { data, error } = await supabase
      .from("skills")
      .select("id, slug, name, category")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw mapDatabaseError(error);
    return apiOk(data ?? []);
  } catch (err) {
    return apiError(err);
  }
}
