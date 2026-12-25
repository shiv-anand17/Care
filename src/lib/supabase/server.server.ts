import "@tanstack/react-start/server-only";
import { createServerClient } from "@supabase/ssr";
import { getCookies, setCookie } from "@tanstack/react-start/server";
import { getSupabaseConfig } from "./env";

/** Per-request server Supabase client reading and writing HTTP cookies via TanStack Start. */
export function createSupabaseServerClient() {
  const { url, anonKey } = getSupabaseConfig();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        const all = getCookies();
        return Object.entries(all).map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            setCookie(name, value, options);
          }
        } catch {
          // Headers may already be sent during streaming; middleware/next request handles refresh.
        }
      },
    },
  });
}
