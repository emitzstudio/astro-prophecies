// Short, original descriptions of traditional symbolism. These describe what
// a placement is *associated with* in the tradition — never a prediction.
import type { PlanetId } from "@/lib/astro/constants";

export const SIGN_TRAITS = [
  "Fire, movable. Associated with initiative, courage and directness.",
  "Earth, fixed. Associated with steadiness, patience and appreciation of comfort.",
  "Air, dual. Associated with curiosity, communication and adaptability.",
  "Water, movable. Associated with nurture, memory and emotional sensitivity.",
  "Fire, fixed. Associated with dignity, generosity and self-expression.",
  "Earth, dual. Associated with analysis, service and attention to detail.",
  "Air, movable. Associated with balance, fairness and partnership.",
  "Water, fixed. Associated with depth, intensity and transformation.",
  "Fire, dual. Associated with philosophy, travel and higher learning.",
  "Earth, movable. Associated with ambition, structure and responsibility.",
  "Air, fixed. Associated with independence, ideals and community.",
  "Water, dual. Associated with compassion, imagination and devotion.",
];

export const PLANET_THEMES: Record<PlanetId, string> = {
  Su: "Soul, father, authority, vitality",
  Mo: "Mind, mother, emotions, nourishment",
  Ma: "Energy, courage, siblings, property",
  Me: "Intellect, speech, trade, learning",
  Ju: "Wisdom, teachers, children, dharma",
  Ve: "Love, beauty, comfort, the arts",
  Sa: "Discipline, time, service, endurance",
  Ra: "Ambition, the unfamiliar, worldly desire",
  Ke: "Detachment, insight, spiritual release",
  Ur: "Change, invention, awakening",
  Ne: "Imagination, ideals, dissolution",
  Pl: "Power, depth, regeneration",
};

export const HOUSE_THEMES = [
  "Self, body, outlook", "Wealth, family, speech", "Courage, siblings, effort", "Home, mother, inner peace",
  "Children, creativity, intellect", "Health, service, obstacles", "Partnership, marriage, others", "Longevity, transformation, the hidden",
  "Fortune, dharma, teachers", "Career, status, action", "Gains, friends, aspirations", "Loss, liberation, distant lands",
];

export const ELEMENT_NOTES: Record<string, string> = {
  Wood: "Growth, planning, flexibility",
  Fire: "Expression, warmth, visibility",
  Earth: "Stability, trust, nourishment",
  Metal: "Structure, precision, resolve",
  Water: "Wisdom, flow, adaptability",
};
