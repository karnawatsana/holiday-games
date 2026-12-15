import { EVENT } from "@/lib/config";

// Mirrors the invite's top row: short blocks split by thin cream lines.
// The blocks share the width and wrap onto two lines on a phone.
export function HeaderStrip() {
  const blocks = [EVENT.name, EVENT.dateLabel, `At the ${EVENT.venue}`];
  return (
    <nav aria-label="Event details" className="border-b border-cream/40">
      <ul className="label strip mx-auto grid max-w-3xl grid-cols-1 text-sm leading-tight sm:grid-cols-3">
        {blocks.map((b, i) => (
          <li
            key={b}
            className={`flex min-h-12 items-center justify-center px-3 py-1 text-center ${i > 0 ? "border-t border-cream/40 sm:border-l sm:border-t-0" : ""}`}
          >
            {b}
          </li>
        ))}
      </ul>
    </nav>
  );
}
