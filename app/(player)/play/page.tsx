import { redirect } from "next/navigation";

// Everything is on one screen now.
export default function Page() {
  redirect("/team");
}
