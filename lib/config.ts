// One editable place for the event details. Shown on the splash screen,
// the header strip and the big screen.
export const EVENT = {
  name: "The Family Holiday Games",
  // Edit the full date here. The invite only says "the 19th, in the morning".
  dateLabel: "19th, Morning",
  venue: "Karjat Villa",
  teamsNote: "Teams announced on the day",
  bringNote: "Bring comfortable shoes and clothes",
  inviteWording:
    "Teams to be announced on the day. Please bring comfortable shoes and clothes.",
} as const;

// The only colours in the app. Mirrors the CSS variables in globals.css.
export const TEAM_COLORS = {
  sky: { name: "Sky Blue", hex: "#67A0DA" },
  mustard: { name: "Mustard Yellow", hex: "#F9C640" },
  pink: { name: "Pink", hex: "#F48AA0" },
  pine: { name: "Pine Green", hex: "#0B5E20" },
} as const;

export type TeamColorKey = keyof typeof TEAM_COLORS;
export const TEAM_COLOR_KEYS = Object.keys(TEAM_COLORS) as TeamColorKey[];
