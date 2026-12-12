import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only client using the secret key. Never import this in a client component.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, "public", any>;
let client: Db | null = null;

export function admin() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      // New-style secret keys go in the apikey header only; drop the Bearer copy.
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key === "proxy-injected") {
            // Sandbox only: a proxy adds the real key. Strip the dummy one.
            headers.delete("apikey");
            headers.delete("Authorization");
          } else if (key.startsWith("sb_")) headers.delete("Authorization");
          return fetch(input, { ...init, headers, cache: "no-store" });
        },
      },
    });
  }
  return client;
}
