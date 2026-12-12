import "server-only";
import { admin } from "@/lib/supabase/admin";

export const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 40);
export const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Duplicate names get a number appended: "Sam", "Sam 2", "Sam 3". */
export async function uniqueName(wanted: string, exceptId?: string) {
  const { data } = await admin().from("players").select("id,name");
  const taken = (data ?? []).filter((p) => p.id !== exceptId).map((p) => String(p.name).toLowerCase());
  if (!taken.includes(wanted.toLowerCase())) return wanted;
  for (let n = 2; n < 100; n++) {
    const c = `${wanted} ${n}`;
    if (!taken.includes(c.toLowerCase())) return c;
  }
  return `${wanted} ${Date.now() % 1000}`;
}
