import { Title } from "@/components/ui/Title";
import { EventConsole } from "@/components/host/EventConsole";

export default function Page() {
  return (
    <div className="flex flex-col gap-5">
      <Title before="The" accent="event" as="h1" className="text-4xl" />
      <EventConsole />
    </div>
  );
}
