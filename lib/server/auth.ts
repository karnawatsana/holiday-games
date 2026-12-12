import "server-only";
import { createHash } from "node:crypto";
import { admin } from "@/lib/supabase/admin";

export function hashToken(token: string) {
  return createHash("sha256")
    .update(`${process.env.SESSION_SECRET ?? ""}:${token}`)
    .digest("hex");
}

export function readToken(req: Request) {
  const t = req.headers.get("x-device-token") ?? "";
  return /^[A-Za-z0-9-]{16,64}$/.test(t) ? t : null;
}

/** The player tied to this device, or null. */
export async function playerFromRequest(req: Request) {
  const token = readToken(req);
  if (!token) return null;
  const { data } = await admin()
    .from("players")
    .select("*")
    .eq("device_token_hash", hashToken(token))
    .maybeSingle();
  return data as PlayerRow | null;
}

export type PlayerRow = {
  id: string;
  name: string;
  photo_url: string | null;
  team_id: string | null;
  is_captain: boolean;
  joined_at: string | null;
};
