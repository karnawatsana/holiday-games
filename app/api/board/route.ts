import { loadBoard } from "@/lib/server/board";

// Public and read-only: what the TV shows.
export async function GET() {
  return Response.json(await loadBoard());
}
