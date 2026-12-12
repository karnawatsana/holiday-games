// String-lights garland. Flat shapes, no outlines. Bulbs twinkle slowly.
const BULB_COLORS = ["var(--mustard)", "var(--pink)", "var(--sky)", "var(--orange)"];

export function Garland({
  swags = 8,
  className = "",
}: {
  swags?: number;
  className?: string;
}) {
  const W = 100; // width of one swag
  const sag = 22;
  const total = swags * W;
  const bulbs: { x: number; y: number; c: string; key: number }[] = [];
  let d = `M0 6`;
  for (let i = 0; i < swags; i++) {
    const x0 = i * W;
    d += ` Q${x0 + W / 2} ${6 + sag * 2} ${x0 + W} 6`;
    // three bulbs per swag, placed on the curve (t = .2, .5, .8)
    [0.2, 0.5, 0.8].forEach((t, j) => {
      const x = x0 + W * t;
      const y = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * (6 + sag * 2) + t * t * 6;
      bulbs.push({ x, y, c: BULB_COLORS[(i * 3 + j) % 4], key: i * 3 + j });
    });
  }
  return (
    <svg
      viewBox={`0 0 ${total} 52`}
      className={className}
      role="presentation"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <path d={d} fill="none" stroke="var(--cream)" strokeWidth="2.5" strokeLinecap="round" />
      {bulbs.map((b) => (
        <g key={b.key} className="bulb">
          <rect x={b.x - 3} y={b.y} width="6" height="6" rx="1.5" fill="var(--navy)" />
          <path
            d={`M${b.x - 6} ${b.y + 5} Q${b.x - 7} ${b.y + 19} ${b.x} ${b.y + 19} Q${b.x + 7} ${b.y + 19} ${b.x + 6} ${b.y + 5} Z`}
            fill={b.c}
          />
        </g>
      ))}
    </svg>
  );
}
