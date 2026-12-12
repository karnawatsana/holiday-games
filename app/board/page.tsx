import { Board } from "@/components/board/Board";

export const metadata = { title: "The Family Holiday Games · Big screen" };

// Read-only. Open this on the TV or projector; it updates by itself.
export default function BoardPage() {
  return <Board />;
}
