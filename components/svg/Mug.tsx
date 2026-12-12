// Steaming mug. The steam wisps drift gently.
export function Mug({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" className={className} aria-hidden="true">
      <g fill="none" stroke="var(--cream)" strokeWidth="4" strokeLinecap="round">
        <path className="steam" d="M32 24c-5-5 5-9 0-15" />
        <path className="steam" d="M48 24c-5-5 5-9 0-15" />
        <path className="steam" d="M64 24c-5-5 5-9 0-15" />
      </g>
      <path d="M18 34h56v28a22 22 0 0 1-22 22h-12a22 22 0 0 1-22-22z" fill="var(--pine)" />
      <path d="M74 42h6a10 10 0 0 1 0 20h-6v-7h5a3 3 0 0 0 0-6h-5z" fill="var(--pine)" />
      <rect x="18" y="34" width="56" height="9" rx="4.5" fill="var(--cream)" />
      <circle cx="34" cy="62" r="4" fill="var(--pink)" />
      <circle cx="46" cy="70" r="4" fill="var(--mustard)" />
      <circle cx="58" cy="62" r="4" fill="var(--sky)" />
    </svg>
  );
}
