import { Mug } from "@/components/svg/Mug";

// Placeholder. Built out in a later step.
export default function Page() {
  return (
    <div className="flex flex-col items-center gap-6 pt-10 text-center">
      <Mug size={88} />
      <h1 className="display text-4xl">Next up</h1>
      <p className="max-w-xs text-xl">No game is live right now. When the host starts one, its rules show up here.</p>
    </div>
  );
}
