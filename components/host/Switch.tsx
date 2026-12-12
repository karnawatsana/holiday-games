"use client";

export function Switch({
  label,
  hint,
  on,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-lg font-semibold">{label}</p>
        {hint && <p className="text-base opacity-80">{hint}</p>}
      </div>
      <button
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={`relative h-12 w-20 shrink-0 rounded-full border-2 border-navy transition-colors disabled:opacity-50 ${on ? "bg-pine" : "bg-cream"}`}
      >
        <span className={`absolute top-1 h-9 w-9 rounded-full transition-all ${on ? "left-[2.35rem] bg-cream" : "left-1 bg-navy"}`} />
        <span className="sr-only">{on ? "On" : "Off"}</span>
      </button>
    </div>
  );
}
