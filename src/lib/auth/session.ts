import { FULL_ACCESS, normalizeAccess } from "@/lib/auth/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { USER_ROLES, type StaffAccess, type UserRole } from "@/types/domain";

export type AuthState =
  | { status: "unconfigured" }
  | { status: "anonymous" }
  | { status: "unavailable" }
  | { status: "forbidden"; email: string }
  | {
      status: "staff";
      userId: string;
      email: string;
      fullName: string;
      role: UserRole;
      access: StaffAccess;
    };

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrateur",
  agent: "Agent",
};

export function roleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}

function isStaffRole(role: string): role is UserRole {
  return USER_ROLES.some((known) => known === role);
}

/** Lit l'utilisateur Supabase puis son rôle. Le proxy ne fait pas cette vérification. */
export async function getAuthState(): Promise<AuthState> {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { status: "anonymous" };
  }

  const withAccess = await supabase
    .from("profiles")
    .select("role, full_name, email, access")
    .eq("id", data.user.id)
    .maybeSingle();
  const profileResult = withAccess.error
    ? await supabase.from("profiles").select("role, full_name, email").eq("id", data.user.id).maybeSingle()
    : withAccess;

  if (profileResult.error) {
    return { status: "unavailable" };
  }

  const profile = profileResult.data;

  if (!profile || !isStaffRole(profile.role)) {
    return { status: "forbidden", email: data.user.email ?? "" };
  }

  return {
    status: "staff",
    userId: data.user.id,
    email: profile.email || data.user.email || "",
    fullName: profile.full_name,
    role: profile.role,
    access: withAccess.error ? FULL_ACCESS : normalizeAccess(withAccess.data?.access),
  };
}
