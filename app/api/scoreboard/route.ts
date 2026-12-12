import { loadStandings } from "@/lib/server/results";

// Public: the same numbers every phone and the big screen show.
export async function GET() {
  return Response.json(await loadStandings());
}
