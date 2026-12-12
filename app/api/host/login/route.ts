import { clientIp, lockedOut, makeSession, noteAttempt, pinMatches, sessionCookie } from "@/lib/server/host";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const wait = lockedOut(ip);
  if (wait) return Response.json({ error: `Too many tries. Please wait ${wait} seconds.` }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const ok = pinMatches(String(body.pin ?? ""));
  noteAttempt(ip, ok);
  if (!ok) return Response.json({ error: "That PIN is not right." }, { status: 401 });
  // The PIN is right, but a session cannot be signed without the secret. Say so, instead of looping silently.
  if (!process.env.SESSION_SECRET) {
    return Response.json({ error: "The site is missing its SESSION_SECRET setting. Add it in Vercel, then redeploy." }, { status: 500 });
  }
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(makeSession()) } });
}

export async function DELETE() {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie("", 0) } });
}
