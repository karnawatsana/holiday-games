// One editable place for the event details. Shown on the splash screen,
// the header strip and the big screen.
export const EVENT = {
  name: "The Family Holiday Games",
  // Edit the date here. It shows on the splash, header strip and join screen.
  dateLabel: "19th December",
  venue: "Karjat Villa",
  tagline: "A family tournament.",
} as const;

// The only colours in the app. Mirrors the CSS variables in globals.css.
export const TEAM_COLORS = {
  sky: { name: "Sky Blue", hex: "#659DD7" },
  mustard: { name: "Mustard Yellow", hex: "#FECC55" },
  pink: { name: "Pink", hex: "#FB859F" },
  pine: { name: "Pine Green", hex: "#03651B" },
} as const;

export type TeamColorKey = keyof typeof TEAM_COLORS;
export const TEAM_COLOR_KEYS = Object.keys(TEAM_COLORS) as TeamColorKey[];

// Clue Chase. The final clue appears once a team has filled every letter slot.
export const FINALE_CLUE = "Shiny strands that hang on the tree.";
