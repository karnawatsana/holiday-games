import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "hg_host";
const TTL = 24 * 3600; // a host session lasts one day
const secret = () => process.env.SESSION_SECRET ?? "";
const sig = (exp: string) => createHmac("sha256", secret()).update(`host:${exp}`).digest("hex");

/** A signed, expiring session value. Only someone who knows the PIN can get one. */
export const makeSession = () => {
  const exp = String(Math.floor(Date.now() / 1000) + TTL);
  return `${exp}.${sig(exp)}`;
};

export function isHost(req: Request) {
  if (!secret()) return false; // never trust a session without a signing secret
  const c = (req.headers.get("cookie") ?? "").split(/;\s*/).find((s) => s.startsWith(`${COOKIE}=`));
  if (!c) return false;
  const [exp, s] = decodeURIComponent(c.slice(COOKIE.length + 1)).split(".");
  if (!exp || !s || Number(exp) < Date.now() / 1000) return false;
  const a = Buffer.from(s);
  const b = Buffer.from(sig(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const sessionCookie = (value: string, maxAge = TTL) =>
  `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${
    process.env.NODE_ENV === "production" ? "; Secure" : ""
  }`;

export function pinMatches(pin: string) {
  const want = process.env.HOST_PIN ?? "";
  if (!want) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(pin), h(want));
}

// Slow down PIN guessing: 5 wrong tries lock that device out for a minute.
// (In-memory, so it is per server instance. Fine for a one-day family event.)
const tries = new Map<string, { fails: number; until: number }>();
export function lockedOut(ip: string) {
  const t = tries.get(ip);
  return t && t.until > Date.now() ? Math.ceil((t.until - Date.now()) / 1000) : 0;
}
export function noteAttempt(ip: string, ok: boolean) {
  if (ok) return void tries.delete(ip);
  const t = tries.get(ip) ?? { fails: 0, until: 0 };
  t.fails += 1;
  if (t.fails >= 5) {
    t.fails = 0;
    t.until = Date.now() + 60_000;
  }
  tries.set(ip, t);
}
export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
