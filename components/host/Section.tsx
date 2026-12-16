"use client";
import { useEffect, useRef } from "react";

// One block of the host page. Native <details>: no state to manage, works with one tap,
// and opens itself when the page is opened at its #anchor.
export function Section({
  id,
  title,
  hint,
  defaultOpen = false,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (location.hash === `#${id}` && ref.current) {
      ref.current.open = true;
      ref.current.scrollIntoView();
    }
  }, [id]);
  return (
    <details ref={ref} id={id} open={defaultOpen} className="group scroll-mt-4">
      <summary className="glass flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-full px-5 py-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="display-soft block text-2xl leading-tight">{title}</span>
          {hint && <span className="block text-base opacity-80">{hint}</span>}
        </span>
        <span aria-hidden="true" className="text-2xl transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  );
}
