import { admin } from "@/lib/supabase/admin";
import { playerFromRequest } from "@/lib/server/auth";
import { playerState } from "@/lib/server/state";

// Body is the raw JPEG (already shrunk to ~600px in the browser). DELETE removes it.
export async function POST(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 100 || buf.length > 1_500_000) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }
  const db = admin();
  const path = `${p.id}.jpg`;
  const { error } = await db.storage.from("photos").upload(path, buf, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) return Response.json({ error: "Photo upload failed. Please try again." }, { status: 500 });
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${path}?v=${Date.now()}`;
  const { data } = await db.from("players").update({ photo_url: url }).eq("id", p.id).select("*").single();
  return Response.json(await playerState(data!));
}

export async function DELETE(req: Request) {
  const p = await playerFromRequest(req);
  if (!p) return Response.json({ error: "not_joined" }, { status: 401 });
  const db = admin();
  await db.storage.from("photos").remove([`${p.id}.jpg`]);
  const { data } = await db.from("players").update({ photo_url: null }).eq("id", p.id).select("*").single();
  return Response.json(await playerState(data!));
}
