import { Suspense } from "react";
import { HostShell } from "@/components/host/HostShell";

export const metadata = { title: "Host console" };

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-lg">One moment…</p>}>
      <HostShell>{children}</HostShell>
    </Suspense>
  );
}
