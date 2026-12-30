export const COLOURS = {
  green: { name: "Green", bg: "#0B7A4B", fg: "#FFFFFF" },
  blue: { name: "Blue", bg: "#1749B0", fg: "#FFFFFF" },
  red: { name: "Red", bg: "#C4202F", fg: "#FFFFFF" },
  orange: { name: "Orange", bg: "#F07A1A", fg: "#1C2321" },
  yellow: { name: "Yellow", bg: "#F7C313", fg: "#1C2321" },
  teal: { name: "Teal", bg: "#0C6C78", fg: "#FFFFFF" },
  plum: { name: "Plum", bg: "#7A2255", fg: "#FFFFFF" },
  grey: { name: "Grey", bg: "#46525A", fg: "#FFFFFF" },
} as const;
export type Colour = keyof typeof COLOURS;
export const COLOUR_KEYS = Object.keys(COLOURS) as Colour[];
export const colourOf = (c: string) => COLOURS[(c in COLOURS ? c : "green") as Colour];
