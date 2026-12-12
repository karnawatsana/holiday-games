import { admin } from "@/lib/supabase/admin";
import { playerFromRequest } from "@/lib/server/auth";
import { cleanName, uniqueName } from "@/lib/server/names";
import { playerState } from "@/lib/server/state";

export async function GET(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  return Response.json(await playerState(p));
}

// Players can change only their own name.
export async function PATCH(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const name = cleanName(String(body.name ?? ""));
  if (!name) return Response.json({ error: "Please type a name." }, { status: 400 });
  const { data } = await admin()
    .from("players")
    .update({ name: await uniqueName(name, p.id) })
    .eq("id", p.id)
    .select("*")
    .single();
  return Response.json(await playerState(data!));
}
