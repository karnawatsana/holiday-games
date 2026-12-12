"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public key: phones use it only to listen for live changes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, "public", any>;
let client: Db | null = null;

export function browserClient() {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 5 } } },
    );
  }
  return client;
}
