import { createClient } from "@supabase/supabase-js";

import { requireSupabasePublicConfig } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/** Client serveur réservé à la création des comptes. N'est jamais importé par le navigateur. */
export function createSupabaseAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    return null;
  }

  const { url } = requireSupabasePublicConfig();

  return createClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
