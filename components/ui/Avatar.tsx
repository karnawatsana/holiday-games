import type { TeamColorKey } from "@/lib/config";
import { colorVar, onColor } from "@/lib/teamColor";

// Circular photo with a cream ring. No photo: initials on a team-colour circle.
export function Avatar({
  name,
  src,
  color = "sky",
  size = 56,
}: {
  name: string;
  src?: string | null;
  color?: TeamColorKey;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}]/gu, ""))
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-[3px] ring-cream"
      style={{
        width: size,
        height: size,
        background: colorVar(color),
        color: onColor(color),
        fontSize: Math.max(size < 48 ? 14 : 18, size * 0.38),
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} width={size} height={size} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="display" aria-label={name}>
          {initials}
        </span>
      )}
    </span>
  );
}
