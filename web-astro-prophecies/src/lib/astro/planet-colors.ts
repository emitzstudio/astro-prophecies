import type { PlanetId } from "./constants";

/** The colour each graha traditionally owns (Navagraha colours), tuned to read on ivory.
 * bg is the fill, fg the text colour that stays legible on it. Saturn is charcoal, not blue. */
export const PLANET_COLOR: Record<PlanetId, { bg: string; fg: string }> = {
  Su: { bg: "#E8801F", fg: "#FFFFFF" }, // copper-orange
  Mo: { bg: "#DCE3E8", fg: "#2B3A44" }, // pearl white
  Ma: { bg: "#C32D1E", fg: "#FFFFFF" }, // red
  Me: { bg: "#2F9A5A", fg: "#FFFFFF" }, // green
  Ju: { bg: "#F0BE2B", fg: "#3A2A05" }, // yellow
  Ve: { bg: "#F4D6E4", fg: "#6B1E45" }, // white-rose
  Sa: { bg: "#3E3A42", fg: "#FFFFFF" }, // black / charcoal
  Ra: { bg: "#7B6F68", fg: "#FFFFFF" }, // smoke
  Ke: { bg: "#A8672D", fg: "#FFFFFF" }, // brown, variegated
  Ur: { bg: "#8FB5B0", fg: "#10302D" },
  Ne: { bg: "#9CA7B5", fg: "#1E2733" },
  Pl: { bg: "#8A7A8A", fg: "#FFFFFF" },
};
