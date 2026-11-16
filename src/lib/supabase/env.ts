export type SupabasePublicConfig = {
  url: string;
  anonKey: string;
};

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      "Configuration Supabase absente. Définissez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY dans .env.local.",
    );
    this.name = "SupabaseConfigError";
  }
}

/** Lit uniquement les clés publiques. Retourne null tant que .env.local n'est pas renseigné. */
export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}

export function requireSupabasePublicConfig(): SupabasePublicConfig {
  const config = getSupabasePublicConfig();

  if (!config) {
    throw new SupabaseConfigError();
  }

  return config;
}
