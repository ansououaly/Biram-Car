import { getAuthState, type AuthState } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type StaffAuth = Extract<AuthState, { status: "staff" }>;
type StaffClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export async function requireStaff(): Promise<
  | { ok: true; supabase: StaffClient; auth: StaffAuth }
  | { ok: false; message: string }
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "La connexion n'est pas encore activée." };
  }

  const auth = await getAuthState();

  if (auth.status !== "staff") {
    return { ok: false, message: "Action non autorisée." };
  }

  return { ok: true, supabase: await createSupabaseServerClient(), auth };
}
