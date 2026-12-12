import type { TeamColorKey } from "./config";

export const colorVar = (k: TeamColorKey) => `var(--${k})`;
// Readable text colour to sit on top of each team colour.
export const onColor = (k: TeamColorKey) => (k === "pine" ? "var(--cream)" : "var(--navy)");
