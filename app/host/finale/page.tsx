import { Title } from "@/components/ui/Title";
import { FinaleConsole } from "@/components/host/FinaleConsole";

export default function Page() {
  return (
    <div className="flex flex-col gap-5">
      <Title before="The" accent="finale" as="h1" className="text-4xl" />
      <FinaleConsole />
    </div>
  );
}
