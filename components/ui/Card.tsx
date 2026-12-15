import type { TeamColorKey } from "@/lib/config";
import { colorVar } from "@/lib/teamColor";

// Cream card, 20px radius, navy text, team-colour band on top.
export function Card({
  color,
  title,
  children,
  className = "",
}: {
  color?: TeamColorKey;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`overflow-hidden rounded-[24px] bg-cream text-navy lift ${className}`}>
      {color && <div className="h-4" style={{ background: colorVar(color) }} aria-hidden="true" />}
      <div className="p-5">
        {title && <h3 className="display mb-2 text-2xl">{title}</h3>}
        {children}
      </div>
    </section>
  );
}
