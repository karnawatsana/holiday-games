import Link from "next/link";

// Cream pill on red, or pine pill on cream. One primary action per screen.
type Props = {
  children: React.ReactNode;
  tone?: "cream" | "pine";
  href?: string;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ children, tone = "cream", href, className = "", ...rest }: Props) {
  const cls = `btn label inline-flex min-h-12 items-center justify-center rounded-full px-8 py-3 text-base transition-transform active:scale-95 disabled:opacity-50 ${
    tone === "cream" ? "bg-cream text-cranberry" : "bg-pine text-cream"
  } ${className}`;
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}
