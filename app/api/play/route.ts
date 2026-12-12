import { playState } from "@/lib/server/play";

// Public: the game card every phone shows.
export async function GET() {
  return Response.json(await playState());
}
