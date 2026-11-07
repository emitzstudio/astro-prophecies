import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SOFTWARE_MODULES } from "@/data/software";

/** One-click studio launcher: each icon says what the studio is; the name sits underneath in small type. */
const G = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" stroke="url(#dockGold)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);

const ICONS: Record<string, ReactNode> = {
  // Kundli: North-Indian diamond chart
  astrology: <G><rect x="4" y="4" width="24" height="24" rx="1.5" /><path d="M4 4l24 24M28 4L4 28M16 4l12 12-12 12L4 16z" /></G>,
  // Annual solar return: sun inside a yearly ring
  varshaphal: <G><circle cx="16" cy="16" r="5" /><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l2.5 2.5M22.5 22.5L25 25M25 7l-2.5 2.5M9.5 22.5L7 25" /></G>,
  // Lal Kitab: the red book with a palm line
  lalkitab: <G><path d="M7 5h15a3 3 0 013 3v19H10a3 3 0 01-3-3z" /><path d="M7 24a3 3 0 013-3h15M13 11c2-2 5-2 7 0M13 15c2-1.5 4-1.5 6 0" /></G>,
  // Match making: two interlocked rings
  matching: <G><circle cx="12" cy="17" r="7" /><circle cx="20" cy="17" r="7" /><path d="M16 4l1.2 2.6 2.8.3-2.1 1.9.6 2.7L16 10.2l-2.5 1.3.6-2.7L12 6.9l2.8-.3z" /></G>,
  // Prashna: question mark under a star
  prashna: <G><circle cx="16" cy="16" r="12" /><path d="M12 12.5a4 4 0 118 1c0 2.5-4 2.8-4 5.5M16 23v.5" /></G>,
  // KP: cusp wheel with sub-divisions
  kp: <G><circle cx="16" cy="16" r="12" /><circle cx="16" cy="16" r="5" /><path d="M16 4v7M16 21v7M4 16h7M21 16h7M7.5 7.5l5 5M19.5 19.5l5 5M24.5 7.5l-5 5M12.5 19.5l-5 5" /></G>,
  // Nadi: palm-leaf manuscript
  nadi: <G><path d="M4 22C8 10 18 5 28 6c0 10-6 19-17 20-3 .3-5-1-7-4z" /><path d="M5 27C12 20 18 15 25 9M12 21l-1-5M16 17l-1-5M20 13l-.5-4" /></G>,
  // Numerology: number seven in a hexagon
  numerology: <G><path d="M16 3l11 6.5v13L16 29 5 22.5v-13z" /><path d="M11.5 11.5h9l-5 10M13 17h5" /></G>,
  // Vastu: house with compass
  vastu: <G><path d="M4 15L16 4l12 11M7 13v14h18V13" /><circle cx="16" cy="20" r="4" /><path d="M16 17.5l1.4 2.5-1.4 2.5-1.4-2.5z" /></G>,
  // Tarot: fanned cards with a star
  tarot: <G><rect x="9" y="5" width="14" height="22" rx="2" /><path d="M9 8L4 10l4 15 1.5-.5M23 8l5 2-4 15-1.5-.5" /><path d="M16 11l1.5 3.5 3.5.3-2.7 2.3.9 3.4L16 18.700l-3.200 1.800.9-3.400-2.700-2.300 3.500-.3z" /></G>,
  // Western: wheel with Aries glyph
  western: <G><circle cx="16" cy="16" r="12.5" /><circle cx="16" cy="16" r="8" /><path d="M11.500 20.500c-2-5 0-9 4.500-9s6.500 4 4.500 9M16 11.500V23" /></G>,
  // Chinese BaZi: yin-yang
  chinese: <G><circle cx="16" cy="16" r="12.500" /><path d="M16 3.500a6.250 6.250 0 000 12.500 6.250 6.250 0 010 12.500" /><circle cx="16" cy="9.750" r="1.200" /><circle cx="16" cy="22.250" r="1.200" /></G>,
  // Hellenistic: Greek temple column
  // Graphology: a flowing signature stroke over a baseline
  graphology: <G><path d="M4 20c3-9 5-12 7-12s-1 12 2 12 3-8 6-8 1 7 3 7 3-3 6-5M4 27h24" /></G>,
  // Palmistry: open hand with palm lines
  palmistry: <G><path d="M9 16V8.500a1.500 1.500 0 013 0V14M12 14V5.500a1.500 1.500 0 013 0V14M15 14V6.500a1.500 1.500 0 013 0V15M18 15V9.500a1.500 1.500 0 013 0V19c0 5-3 9-8 9s-6-3-8-6l-2-3c-.8-1.300.5-3 2-2l2 1.500" /><path d="M13 22c1.500-1 4-1 6-3M13 18c2 0 4-.5 6-1" /></G>,
  hellenistic: <G><path d="M5 9l11-5 11 5M7 9h18M9 12h14M11 12v13M16 12v13M21 12v13M7 25h18M5 28h22" /></G>,
};

export function SoftwareDock() {
  return (
    <nav aria-label="Open a studio" className="sticky top-0 z-50 h-[78px] border-b border-[#E3C27A]/25 bg-[#06281E] px-2 sm:px-6">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs><linearGradient id="dockGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FBEBB5" /><stop offset="1" stopColor="#C9A24B" /></linearGradient></defs>
      </svg>
      <ul className="mx-auto flex w-max max-w-full snap-x gap-0 overflow-x-auto py-1 [scrollbar-width:none]">
        {SOFTWARE_MODULES.map((m) => (
          <li key={m.id} className="snap-start">
            <Link to={m.path} title={`${m.sub} — open`} aria-label={`${m.name}: open the studio`}
              className="group flex w-[4.5rem] flex-col sm:w-[4.6rem] items-center gap-0.5 rounded-xl px-1 py-1 transition-all hover:-translate-y-0.5 hover:bg-[#E3C27A]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E3C27A]">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#E3C27A]/40 bg-gradient-to-b from-[#134C3A] to-[#0A3326] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_10px_-4px_rgba(0,0,0,0.6)] transition-shadow group-hover:shadow-[0_0_22px_-4px_rgba(243,222,158,0.7)]">
                {ICONS[m.id]}
              </span>
              <span className="line-clamp-2 w-full text-balance text-center text-[9.5px] font-semibold leading-[1.1] tracking-wide text-cream/80 group-hover:text-cream">{m.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
