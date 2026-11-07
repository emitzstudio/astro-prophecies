import { useId } from "react";
import { cn } from "@/lib/utils";

/** University of Astro Prophecies crest: the zodiac wheel behind a violet shield — a gold star rising over an open book, with the UAP banner. */
export function Crest({ className }: { className?: string }) {
  return (
    <img
      src="/university/uap-crest-v1.png"
      alt="University of Astro Prophecies crest"
      className={cn("h-10 w-auto", className)}
      draggable={false}
    />
  );
}

/** Round gold-and-violet seal for certificates. */
export function Seal({ className, label = "UNIVERSITY OF ASTRO PROPHECIES · STUDENT'S CORNER · " }: { className?: string; label?: string }) {
  const id = useId().replace(/:/g, "");
  const teeth = Array.from({ length: 36 }, (_, i) => i);
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <defs>
        <linearGradient id={`sg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3DE9A" /><stop offset=".55" stopColor="#C9A24B" /><stop offset="1" stopColor="#8E6B22" />
        </linearGradient>
        <path id={`sp${id}`} d="M100 100 m-64 0 a64 64 0 1 1 128 0 a64 64 0 1 1 -128 0" />
      </defs>
      <g fill={`url(#sg${id})`}>
        {teeth.map((i) => <circle key={i} cx={100 + 92 * Math.cos((i / 36) * Math.PI * 2)} cy={100 + 92 * Math.sin((i / 36) * Math.PI * 2)} r="9" />)}
        <circle cx="100" cy="100" r="90" />
      </g>
      <circle cx="100" cy="100" r="80" fill="#5B21B6" />
      <circle cx="100" cy="100" r="76" fill="none" stroke="#F3DE9A" strokeWidth="1.5" />
      <text fontSize="13" fontFamily="Cinzel, serif" fontWeight="700" fill="#F3DE9A" letterSpacing="2.2">
        <textPath href={`#sp${id}`}>{label}</textPath>
      </text>
      <circle cx="100" cy="100" r="46" fill="none" stroke="#F3DE9A" strokeOpacity=".6" />
      <g transform="translate(100 100)" fill="#F3DE9A">
        <path d="M0 -30 L7 -7 L30 0 L7 7 L0 30 L-7 7 L-30 0 L-7 -7 Z" />
        <circle r="5" fill="#5B21B6" />
      </g>
    </svg>
  );
}
