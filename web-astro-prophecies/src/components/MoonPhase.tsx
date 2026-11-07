/** Moon disc lit according to the Sun–Moon elongation (0 = new, 180 = full). */
export function MoonPhase({ angle, size = 64, className }: { angle: number; size?: number; className?: string }) {
  const a = ((angle % 360) + 360) % 360;
  const r = 50;
  const k = Math.cos((a * Math.PI) / 180); // 1 new → -1 full
  const waxing = a < 180;
  // terminator ellipse x-radius
  const rx = Math.abs(k) * r;
  const litRight = waxing;
  // Build lit path: half circle on lit side + terminator ellipse
  const sweepHalf = litRight ? 1 : 0;
  const terminatorSweep = (k > 0) === litRight ? 0 : 1;
  const d = `M 0 ${-r} A ${r} ${r} 0 0 ${sweepHalf} 0 ${r} A ${rx} ${r} 0 0 ${terminatorSweep} 0 ${-r} Z`;
  const id = `moon-${size}-${Math.round(a)}`;
  return (
    <svg viewBox="-56 -56 112 112" width={size} height={size} className={className} role="img" aria-label={`Moon ${Math.round(((1 - k) / 2) * 100)}% illuminated, ${waxing ? "waxing" : "waning"}`}>
      <defs>
        <radialGradient id={`${id}-g`} cx="40%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#FFF8E7" />
          <stop offset="70%" stopColor="#E6DCC4" />
          <stop offset="100%" stopColor="#B9AE96" />
        </radialGradient>
      </defs>
      <circle r={r + 4} fill="rgba(251,243,226,0.08)" />
      <circle r={r} fill="#1B0F33" stroke="rgba(201,162,75,0.5)" strokeWidth={1} />
      <path d={d} fill={`url(#${id}-g)`} />
      <g fill="rgba(120,105,80,0.25)">
        <circle cx={-14} cy={-12} r={7} />
        <circle cx={12} cy={10} r={9} />
        <circle cx={-6} cy={22} r={5} />
      </g>
    </svg>
  );
}
