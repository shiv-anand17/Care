export type SupabaseConfig = {
  url: string;
  anonKey: string;
};

/** Reads public Supabase configuration from Vite/runtime env. Never reads service-role keys. */
export function getSupabaseConfig(): SupabaseConfig {
  const url = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim() ?? "";
  const anonKey = (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined)?.trim() ?? "";

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.",
    );
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim() &&
      (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined)?.trim(),
  );
}
