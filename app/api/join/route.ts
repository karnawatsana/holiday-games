import { admin } from "@/lib/supabase/admin";
import { hashToken, readToken } from "@/lib/server/auth";
import { cleanName, sameName, uniqueName } from "@/lib/server/names";
import { playerState } from "@/lib/server/state";

// Idempotent: the same name + device always lands on the same profile.
export async function POST(req: Request) {
  const token = readToken(req);
  const body = await req.json().catch(() => ({}));
  const name = cleanName(String(body.name ?? ""));
  if (!token || name.length < 1) return Response.json({ error: "Please type your name." }, { status: 400 });

  const db = admin();
  const hash = hashToken(token);

  // 1. This device already has a profile for this name: done.
  const { data: mine } = await db.from("players").select("*").eq("device_token_hash", hash).maybeSingle();
  if (mine && sameName(mine.name, name)) return Response.json(await playerState(mine));

  // 2. The name is on the roster: claim it (a new phone gets the same profile back).
  const { data: all } = await db.from("players").select("*").eq("is_fake", false);
  const found = (all ?? []).find((p) => sameName(p.name, name));
  let player = found;
  if (found) {
    // free this device from any other profile first, then take this one
    if (mine && mine.id !== found.id) await db.from("players").update({ device_token_hash: null }).eq("id", mine.id);
    const { data } = await db
      .from("players")
      .update({ device_token_hash: hash, joined_at: found.joined_at ?? new Date().toISOString() })
      .eq("id", found.id)
      .select("*")
      .single();
    player = data;
  } else {
    // 3. Walk-in: joins as Unassigned and the host places them.
    if (mine) await db.from("players").update({ device_token_hash: null }).eq("id", mine.id);
    const { data, error } = await db
      .from("players")
      .insert({ name: await uniqueName(name), device_token_hash: hash, joined_at: new Date().toISOString() })
      .select("*")
      .single();
    if (error) return Response.json({ error: "Could not join. Please try again." }, { status: 500 });
    player = data;
  }
  return Response.json(await playerState(player!));
}
