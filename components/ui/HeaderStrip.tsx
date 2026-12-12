import { EVENT } from "@/lib/config";

// Mirrors the invite's top row: short blocks split by thin cream lines.
// The blocks share the width and wrap onto two lines on a phone.
export function HeaderStrip() {
  const blocks = [EVENT.name, EVENT.dateLabel, `At the ${EVENT.venue}`];
  return (
    <nav aria-label="Event details" className="border-b border-cream/40">
      <ul className="label mx-auto grid max-w-3xl grid-cols-3 text-[0.8rem] leading-tight">
        {blocks.map((b, i) => (
          <li
            key={b}
            className={`flex min-h-14 items-center justify-center px-3 py-2 text-center ${i > 0 ? "border-l border-cream/50" : ""}`}
          >
            {b}
          </li>
        ))}
      </ul>
    </nav>
  );
}
