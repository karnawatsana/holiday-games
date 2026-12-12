import { admin } from "@/lib/supabase/admin";

// Names only, for the join autocomplete. No teams, no photos, no ids.
export async function GET() {
  const { data } = await admin().from("players").select("name").eq("is_fake", false).order("name");
  return Response.json({ names: (data ?? []).map((p) => p.name) });
}
