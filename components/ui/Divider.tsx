import { Garland } from "@/components/svg/Garland";

export function Divider({ className = "" }: { className?: string }) {
  return <Garland swags={6} className={`h-10 w-full ${className}`} />;
}
