import { cn } from "@/lib/utils";

const TAU = Math.PI * 2;
const pt = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;

/** Serrated rim: 18 saw teeth leaning the way the discus turns, with the inner ring cut out. */
const RIM = (() => {
  const n = 18, step = TAU / n;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = i * step - Math.PI / 2;
    d += `${i ? "L" : "M"}${pt(24, a)} L${pt(31, a + step * 0.78)} L${pt(26.5, a + step * 0.86)} `;
  }
  d += "Z ";
  // Hole (drawn the other way so evenodd / nonzero both cut it).
  d += `M0 -20 A20 20 0 1 0 0 20 A20 20 0 1 0 0 -20 Z`;
  return d;
})();

/** Twelve spokes as slim lance shapes from the hub to the rim. */
const SPOKES = (() => {
  let d = "";
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12 - Math.PI / 2;
    const w = 0.13;
    d += `M${pt(7.5, a - w)} L${pt(20.5, a)} L${pt(7.5, a + w)} Z `;
  }
  return d;
})();

/**
 * Sudarshan Chakra: Vishnu's spinning discus, used as the studio assistant's mark.
 * A saw-toothed rim, an inner ring, twelve spokes and a hub, all in currentColor.
 * `spin` turns it slowly (stopped for reduced motion).
 */
export function ChakraIcon({ className, spin }: { className?: string; spin?: boolean }) {
  return (
    <svg viewBox="-32 -32 64 64" className={cn(spin && "chakra-spin", className)} fill="currentColor" aria-hidden focusable="false">
      <path d={RIM} fillRule="evenodd" />
      <circle r={17.5} fill="none" stroke="currentColor" strokeWidth={1.6} opacity={0.75} />
      <path d={SPOKES} />
      <circle r={7.5} />
      <circle r={3.2} fill="none" stroke="var(--chakra-hub, rgba(0,0,0,0.35))" strokeWidth={1.6} />
    </svg>
  );
}
