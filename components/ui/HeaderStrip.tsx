import { EVENT } from "@/lib/config";

// Mirrors the invite's top row: five short blocks split by thin cream lines.
// Scrolls sideways on a phone.
export function HeaderStrip() {
  const blocks = [EVENT.name, EVENT.dateLabel, EVENT.venue, EVENT.teamsNote, EVENT.bringNote];
  return (
    <nav aria-label="Event details" className="overflow-x-auto border-b border-cream/40 [scrollbar-width:none]">
      <ul className="label mx-auto flex w-max min-w-full items-stretch justify-start text-[0.8rem] md:justify-center">
        {blocks.map((b, i) => (
          <li
            key={b}
            className={`flex min-h-12 items-center whitespace-nowrap px-4 ${i > 0 ? "border-l border-cream/50" : ""}`}
          >
            {b}
          </li>
        ))}
      </ul>
    </nav>
  );
}
