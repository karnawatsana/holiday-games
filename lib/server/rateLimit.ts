import "server-only";

const hits = new Map<string, number[]>();

/** At most `max` calls per `windowMs` for one key. In memory: a safety net on top of the database cooldowns. */
export function tooMany(key: string, max = 12, windowMs = 10_000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 2000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return recent.length > max;
}
