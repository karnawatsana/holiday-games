import { isHost } from "@/lib/server/host";
import { hostState } from "@/lib/server/hostState";

export async function GET(req: Request) {
  if (!isHost(req)) return Response.json({ error: "Enter the host PIN." }, { status: 401 });
  return Response.json(await hostState());
}
