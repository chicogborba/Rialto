import { loadFont as loadHand } from "@remotion/google-fonts/Caveat";
import { loadFont as loadMarker } from "@remotion/google-fonts/CaveatBrush";
import { loadFont as loadBody } from "@remotion/google-fonts/Kalam";
export { mono, display } from "../theme";

export const hand = loadHand("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily;
export const marker = loadMarker("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
export const body = loadBody("normal", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;

/** A school notebook: cream paper, blue grid, a red margin, blue and red pens, highlighter. */
export const N = {
  paper: "#f5eddb",
  paperDark: "#e9dec4",
  grid: "#a9bdd3",
  margin: "#e0524d",
  ink: "#1d2b53",
  blue: "#2f5bd8",
  red: "#e0524d",
  yellow: "#f2dd7a",
  pink: "#d9a3a8",
  green: "#9cc9a8",
  orange: "#d9822b",
  teal: "#2b8a8a",
  violet: "#7a6bb5",
  white: "#fffdf6",
  shadow: "rgba(29,43,83,0.22)",
} as const;
