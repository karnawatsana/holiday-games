import { HostShell } from "@/components/host/HostShell";

export const metadata = { title: "Host console" };

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return <HostShell>{children}</HostShell>;
}
