// A single chunky five-point star, and a scatter of them.
export function Star({
  size = 28,
  color = "var(--pink)",
  className = "",
}: {
  size?: number;
  color?: string;
  className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill={color}
        d="M12 1.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.2 5.7 20.9l1.5-7.1L1.8 8.9l7.2-.8z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const SPOTS = [
  { x: 6, y: 10, s: 26, c: "var(--pink)" },
  { x: 88, y: 6, s: 34, c: "var(--pine)" },
  { x: 20, y: 70, s: 20, c: "var(--pine)" },
  { x: 76, y: 62, s: 28, c: "var(--pink)" },
  { x: 50, y: 22, s: 16, c: "var(--pink)" },
  { x: 94, y: 88, s: 22, c: "var(--pine)" },
  { x: 8, y: 92, s: 30, c: "var(--pink)" },
];

export function StarField({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {SPOTS.map((p, i) => (
        <span key={i} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <Star size={p.s} color={p.c} />
        </span>
      ))}
    </div>
  );
}
