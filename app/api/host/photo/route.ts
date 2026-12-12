import { admin } from "@/lib/supabase/admin";
import { isHost } from "@/lib/server/host";
import { hostState } from "@/lib/server/hostState";

// Host adds or replaces anyone's photo. Body is the raw JPEG; ?id=<player id>.
export async function POST(req: Request) {
  if (!isHost(req)) return Response.json({ error: "Enter the host PIN." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "Unknown person." }, { status: 400 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 100 || buf.length > 1_500_000) return Response.json({ error: "That photo is too large." }, { status: 413 });
  const db = admin();
  const { error } = await db.storage.from("photos").upload(`${id}.jpg`, buf, { contentType: "image/jpeg", upsert: true });
  if (error) return Response.json({ error: "Photo upload failed." }, { status: 500 });
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${id}.jpg?v=${Date.now()}`;
  await db.from("players").update({ photo_url: url }).eq("id", id);
  return Response.json(await hostState());
}
