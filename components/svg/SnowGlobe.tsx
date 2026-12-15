// A glossy snow globe with a cabin and trees. Palette colours only. Snow drifts
// slowly inside; the motion stops for people who ask for less movement.
export function SnowGlobe({ className = "" }: { className?: string }) {
  const flakes = [
    [78, 70, 0], [104, 52, 1.2], [132, 64, 2.1], [158, 78, 0.6], [92, 96, 1.8],
    [146, 100, 2.7], [118, 84, 0.9], [170, 58, 3.2], [70, 118, 2.4],
  ];
  const sparkle = (x: number, y: number, s: number, d: number) => (
    <path
      key={`${x}-${y}`}
      className="bulb"
      style={{ animationDelay: `${d}s` }}
      d={`M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28} Z`}
      fill="var(--mustard)"
    />
  );
  return (
    <svg viewBox="0 0 240 270" className={className} role="img" aria-label="A snow globe with a cosy cabin">
      <defs>
        <radialGradient id="sg-glow" cx="50%" cy="45%" r="50%">
          <stop offset="0" stopColor="#fecc55" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fecc55" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sg-dome" cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#feecd9" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#feecd9" stopOpacity="0.14" />
          <stop offset="1" stopColor="#feecd9" stopOpacity="0.28" />
        </radialGradient>
        <linearGradient id="sg-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fecc55" />
          <stop offset="1" stopColor="#fd6703" />
        </linearGradient>
        <clipPath id="sg-clip"><circle cx="120" cy="112" r="88" /></clipPath>
      </defs>

      <circle cx="120" cy="120" r="118" fill="url(#sg-glow)" />

      <g clipPath="url(#sg-clip)">
        <circle cx="120" cy="112" r="88" fill="#28264b" opacity="0.55" />
        <ellipse cx="120" cy="188" rx="96" ry="26" fill="#feecd9" />
        {/* trees */}
        <g fill="#03651b">
          <path d="M62 178 L78 138 L94 178 Z" />
          <path d="M66 158 L78 124 L90 158 Z" />
          <path d="M150 180 L168 132 L186 180 Z" />
          <path d="M154 156 L168 118 L182 156 Z" />
        </g>
        <g fill="#feecd9" opacity="0.9">
          <path d="M70 148 L78 124 L86 148 Q78 143 70 148 Z" />
          <path d="M160 142 L168 118 L176 142 Q168 137 160 142 Z" />
        </g>
        {/* cabin */}
        <rect x="98" y="142" width="52" height="40" rx="3" fill="#fd6703" />
        <rect x="108" y="154" width="14" height="14" rx="2" fill="#fecc55" />
        <rect x="130" y="158" width="12" height="24" rx="2" fill="#28264b" />
        <path d="M90 146 L124 114 L158 146 Z" fill="#28264b" />
        <path d="M96 143 L124 118 L152 143 Q124 134 96 143 Z" fill="#feecd9" />
        <rect x="138" y="116" width="8" height="16" fill="#28264b" />
        {/* snow */}
        {flakes.map(([x, y, d]) => (
          <circle key={`${x}-${y}`} className="flake" style={{ animationDelay: `${-d}s` }} cx={x} cy={y} r="2.6" fill="#feecd9" />
        ))}
      </g>

      <circle cx="120" cy="112" r="88" fill="url(#sg-dome)" stroke="#feecd9" strokeOpacity="0.55" strokeWidth="2" />
      <path d="M62 86 Q72 56 104 44" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />

      <path d="M52 206 Q120 188 188 206 L176 246 Q120 260 64 246 Z" fill="url(#sg-base)" />
      <path d="M52 206 Q120 188 188 206 Q120 220 52 206 Z" fill="#feecd9" opacity="0.55" />

      {sparkle(30, 70, 9, 0)}
      {sparkle(212, 56, 7, 1.4)}
      {sparkle(204, 150, 6, 2.6)}
      {sparkle(24, 160, 5, 0.8)}
    </svg>
  );
}
