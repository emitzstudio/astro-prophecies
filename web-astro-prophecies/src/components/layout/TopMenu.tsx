import type React from "react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import * as NM from "@radix-ui/react-navigation-menu";
import { AccountMenu } from "@/components/account/AccountParts";
import { ChevronDown, Home, Search, Sparkles, Bookmark, ArrowRight } from "lucide-react";
import { RealmIcon } from "@/components/RealmIcon";
import { LockedText } from "@/components/Locked";
import { isLocked as isHardLocked } from "@/config/locked";
import { isAdminOnly, isPremiumPath, PREMIUM_TIP } from "@/config/access";
import { useIsAdmin } from "@/components/RequireAdmin";
import { useLang } from "@/lib/i18n";
const SearchDialog = lazy(() => import("./SearchDialog").then((m) => ({ default: m.SearchDialog })));
import { LanguageMenu } from "./SiteHeader";
import { CALCULATORS, type Calculator } from "@/data/calculators";
import { SUBJECTS, subjectCount, subjectHref } from "@/data/shelves";
import { cn } from "@/lib/utils";

/** One entry in a top-menu panel. */
interface MenuItem { name: string; sub?: string; path: string; icon?: string; children?: MenuItem[] }
interface MenuGroup {
  label: string;
  /** Section landing; also used to mark the trigger active. */
  base: string[];
  cols: { heading?: string; items: MenuItem[]; tree?: boolean; uniTree?: boolean }[];
  cta?: { label: string; path: string };
  align?: "start" | "end";
  wide?: boolean;
  /** Single-column panel. */
  narrow?: boolean;
  /** A plain link in the bar instead of a dropdown. */
  link?: string;
  /** Panel is taller than the screen; the list scrolls. */
  scroll?: boolean;
}

const calcItem = (c: Calculator): MenuItem => ({ name: c.name, path: `/calculators/${c.slug}`, icon: c.icon });

/** Dock icon per top-level section. */
const DOCK_ICON: Record<string, string> = {
  Home: "home", Software: "monitor", Reports: "doc", "Free Tools": "compass", Consult: "users", "Student's Corner": "cap",   "Puja & Homam": "flame", "For Astrologers": "badge", Shop: "bag", Business: "building",
};

/** Two-tone dock glyphs: ink outline plus a warm saffron/gold fill on the key shape. */
const GL = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const WARM = "#F2B24A";
const GLYPH: Record<string, React.ReactElement> = {
  doc: (<><path d="M6 3.5h8l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 19V5A1.5 1.5 0 0 1 6 3.5z" fill={WARM} fillOpacity=".38" /><path d="M6 3.5h8l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 19V5A1.5 1.5 0 0 1 6 3.5z" /><path d="M14 3.5V8h4M8.5 12.5h7M8.5 15.5h5" /></>),
  home: (<><path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" fill={WARM} fillOpacity=".38" /><path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" /><path d="M10 20.5v-5.2a2 2 0 0 1 4 0v5.2" /></>),
  monitor: (<><rect x="3" y="4" width="18" height="12.5" rx="2.2" fill={WARM} fillOpacity=".32" /><rect x="3" y="4" width="18" height="12.5" rx="2.2" /><path d="M9 20.5h6M12 16.5v4" /><path d="m12 7 1.1 2.4 2.5.3-1.9 1.7.5 2.5L12 12.7l-2.2 1.2.5-2.5-1.9-1.7 2.5-.3z" strokeWidth="1.2" /></>),
  compass: (<><circle cx="12" cy="12" r="9" fill={WARM} fillOpacity=".3" /><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z" fill={WARM} fillOpacity=".9" /><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none" /></>),
  users: (<><circle cx="9" cy="8.5" r="3.3" fill={WARM} fillOpacity=".4" /><circle cx="9" cy="8.5" r="3.3" /><path d="M3 20c.4-3.4 2.7-5.2 6-5.2s5.6 1.8 6 5.2" /><path d="M15.6 5.6a3.1 3.1 0 0 1 0 5.8M18 14.9c1.7.7 2.8 2.3 3 4.6" /></>),
  cap: (<><path d="m12 4.5 10 4.7-10 4.7-10-4.7z" fill={WARM} fillOpacity=".45" /><path d="m12 4.5 10 4.7-10 4.7-10-4.7z" /><path d="M6.5 11.6v4.2c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.2" /><path d="M22 9.2v5.6" /></>),
};

/** Apple Dock magnification: the tile under the pointer grows most, its neighbours less, easing back on leave. */
function dockMagnify(list: HTMLElement, x: number | null) {
  list.querySelectorAll<HTMLElement>("[data-dock]").forEach((el) => {
    const face = el.querySelector<HTMLElement>("[data-dock-face]");
    if (!face) return;
    if (x === null) { face.style.transform = ""; return; }
    const r = el.getBoundingClientRect();
    const d = Math.abs(x - (r.left + r.width / 2));
    const k = Math.exp(-((d / 44) ** 2));
    face.style.transform = `scale(${(1 + 0.32 * k).toFixed(3)})`;
  });
}

/** Icon tile over a small label, with a Dock-style dot under the open or current section. */
/** Closed sections plus the admin-only ones (for everyone but the administrator). */
function useClosed() {
  const admin = useIsAdmin();
  return (p: string) => isHardLocked(p) || (isAdminOnly(p) && !admin);
}
const ADMIN_TIP = "Restricted: administrator only";

function DockFace({ label, active, locked }: { label: string; active?: boolean; locked?: boolean }) {
  return (
    <span data-dock-face className="dock-face relative flex flex-col items-center gap-1 px-3 pt-1.5 [transform-origin:50%_50%]">
      <span aria-hidden className="dock-plate" />
      <span aria-hidden data-active={active ? "true" : "false"} className="dock-lens" />
      <span className={cn("relative z-[1] flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:-translate-y-px", locked ? "opacity-50" : "")} style={{ color: active ? "var(--bar-accent)" : "var(--bar-ink)" }}>
        {GLYPH[DOCK_ICON[label] ?? ""] ? <svg viewBox="0 0 24 24" className="h-[26px] w-[26px]" aria-hidden {...GL}>{GLYPH[DOCK_ICON[label]]}</svg> : <RealmIcon name={DOCK_ICON[label] ?? "star"} className="h-[22px] w-[22px]" />}
      </span>
      <span className={cn("relative z-[1] max-w-[84px] truncate text-[11px] font-semibold leading-none", locked && "opacity-50")} style={{ color: active ? "var(--bar-accent)" : "var(--bar-ink)" }}>{label === "Student's Corner" ? "Students" : label === "For Astrologers" ? "Astrologers" : label === "Puja & Homam" ? "Puja" : label}</span>
    </span>
  );
}

/** The full site map, grouped. Every section of the site is reachable from here. */
export const TOP_MENU: MenuGroup[] = [
  { label: "Home", base: ["/"], cols: [], link: "/" },
  {
    label: "Software", base: ["/software", "/kundli", "/matching", "/prashna", "/kp", "/nadi", "/numerology", "/vastu", "/western", "/chinese", "/hellenistic"], wide: true,
    cols: [
      { heading: "Vedic software", items: [
        { name: "Astrology", sub: "Jyotish Studio · free Kundli, dashas", path: "/software/astrology", icon: "monitor" },
        { name: "Varshaphal", sub: "Annual chart · Muntha, Mudda dasha", path: "/software/varshaphal", icon: "sun" },
        { name: "Lal Kitab", sub: "Fixed-house chart and remedies", path: "/software/lalkitab", icon: "leaf" },
        { name: "Match Making", sub: "Guna Milan, Porutham, doshas", path: "/software/matching", icon: "heart" },
        { name: "Prashna", sub: "Tajik & KP chart for the question", path: "/software/prashna", icon: "help" },
        { name: "KP System", sub: "Cuspal sub lords, significators", path: "/software/kp", icon: "grid" },
        { name: "Nadi", sub: "Planet links, Jupiter years", path: "/software/nadi", icon: "leaf" },
        { name: "Combination Finder", sub: "Studio tab · exact moments for a recipe", path: "/software/astrology?tab=finder", icon: "telescope" },
      ] },
      { heading: "Numbers & spaces", items: [
        { name: "Numerology", sub: "Names, business names, Lo Shu", path: "/software/numerology", icon: "hash" },
        { name: "Vastu & Feng Shui", sub: "Two studios in one window", path: "/software/vastu", icon: "home" },
        { name: "Tarot", sub: "Tarot Studio · for reflection", path: "/software/tarot", icon: "cards" },
        { name: "Graphology", sub: "Signature & handwriting, four schools", path: "/software/graphology", icon: "spline" },
        { name: "Palmistry", sub: "Palm reading from a photo, both hands", path: "/software/palmistry", icon: "hand" },
      ] },
      { heading: "World systems", items: [
        { name: "Western", sub: "Transits, progressions, returns", path: "/software/western", icon: "sun" },
        { name: "Chinese BaZi", sub: "Pillars, luck pillars, Ten Gods", path: "/software/chinese", icon: "yin" },
        { name: "Hellenistic", sub: "Lots, releasing, firdaria", path: "/software/hellenistic", icon: "column" },
        { name: "My saved charts", sub: "Open in any program", path: "/account", icon: "book" },
      ] },
    ],
    cta: { label: "All software", path: "/software" },
  },
  {
    label: "Free Tools", base: ["/calculators", "/chakras", "/panchang", "/remedies", "/shop/tools", "/famous", "/nations", "/parties"],
    cols: [
      { items: [
        { name: "Chakras", sub: "All twenty-nine on one page", path: "/chakras", icon: "compass" },
        { name: "Calculators", sub: "Twenty-five tools, shown working", path: "/calculators", icon: "compass" },
        { name: "Panchang & Muhurat", sub: "Tithi · nakshatra · choghadiya", path: "/panchang", icon: "moon" },
        { name: "Card of the Day", sub: "One card, one question", path: "/tarot/read/daily", icon: "cards" },
        { name: "Important Charts", sub: "People · countries · parties", path: "/famous", icon: "star", children: [
          { name: "Famous Charts", sub: "Historical figures · facts only", path: "/famous" },
          { name: "Countries & States", sub: "Founding charts · public record", path: "/nations" },
          { name: "Political Parties", sub: "Founding dates · public record", path: "/parties" },
        ] },
      ] },
    ],
    narrow: true,
  },
  { label: "Reports", base: ["/reports"], cols: [], link: "/reports" },
  {
    label: "Consult", base: ["/consult", "/chat"],
    cols: [
      { items: [
        { name: "Ask AI Astrologer", sub: "AI astrologer reads your chart · free questions daily", path: "/chat?with=ai", icon: "sparkles" },
        { name: "Ask Human Astrologer", sub: "Verified astrologers · queue a request now", path: "/chat?with=human", icon: "users" },
      ] },
    ],
    cta: { label: "How we vet astrologers", path: "/consult" },
    narrow: true,
  },
  {
    label: "Student's Corner", base: ["/university", "/library"],
    cols: [
      { heading: "University of Astro Prophecies", items: [
        { name: "Home", sub: "Certificates to PG diplomas, on weekends", path: "/university", icon: "cap" },
        { name: "Certificate courses", sub: "16 subjects · 8–12 weeks · ₹2,888", path: "/university/courses?type=certificate", icon: "book" },
        { name: "Diploma courses", sub: "6–9 months · with designation", path: "/university/courses?type=diploma", icon: "badge" },
        { name: "PG Diplomas", sub: "1 year · postgraduate level", path: "/university/courses?type=pg-diploma", icon: "cap" },
        { name: "Sample certificates", sub: "Preview and print", path: "/university/certificates", icon: "badge" },
        { name: "Admissions & fees", sub: "Fee table · weekend timetable", path: "/university/admissions", icon: "help" },
      ], uniTree: true },
      { heading: "Library", items: [], tree: true },
    ],
    wide: true,
    cta: { label: "Apply for a course", path: "/university/courses" },
  },
  {
    label: "Puja & Homam", base: ["/puja-homam"],
    cols: [
      { heading: "Book", items: [
        { name: "Pujas & Homams", sub: "Temple rites on Panchang dates", path: "/puja-homam/pujas", icon: "flame" },
        { name: "Chadhava", sub: "Offerings in your name", path: "/puja-homam/chadhava", icon: "flower" },
        { name: "Pandit at home", sub: "Priest for rites at your home", path: "/puja-homam/pandit", icon: "users" },
        { name: "My bookings", sub: "Requests and their status", path: "/puja-homam/bookings", icon: "book" },
      ] },
      { heading: "Plan", items: [
        { name: "Puja & Homam home", sub: "This week's rites", path: "/puja-homam", icon: "home" },
        { name: "Festival calendar", sub: "Vrats and festivals ahead", path: "/puja-homam/calendar", icon: "moon" },
        { name: "Puja guide", sub: "Samagri, steps, glossary", path: "/puja-homam/guide", icon: "cap" },
      ] },
    ],
    cta: { label: "Book a puja", path: "/puja-homam/pujas" },
  },
  {
    label: "For Astrologers", base: ["/astrologers"],
    cols: [
      { items: [
        { name: "Enroll as an Astrologer", sub: "Join our consultant panel", path: "/astrologers/enroll", icon: "badge" },
      ] },
    ],
    align: "end", narrow: true,
  },
  // Closed sections (src/config/locked.ts) show as inactive text, with no panel.
  { label: "Shop", base: ["/shop"], cols: [] },
  { label: "Business", base: ["/business"], cols: [] },
];

function groupActive(g: MenuGroup, pathname: string) {
  if (g.label === "Free Tools" && pathname.startsWith("/shop/tools")) return true;
  if (g.label === "Shop" && pathname.startsWith("/shop/tools")) return false;
  if (g.label === "Home") return pathname === "/";
  return g.base.some((b) => pathname === b || pathname.startsWith(b + "/"));
}

/** Library groups for the Students menu: group, then subject, then the subject's systems. */
const LIB_GROUPS: { name: string; slugs: string[] }[] = [
  { name: "Astrology", slugs: ["jyotish", "western-hellenistic", "chinese"] },
  { name: "Numerology", slugs: ["numerology-nameology"] },
  { name: "Vastu", slugs: ["vastu"] },
  { name: "Others", slugs: ["palmistry-physiognomy", "divination-cartomancy", "mantra-tantra-yantra"] },
];

function UniversityTree({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const row = "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[14.5px] font-semibold leading-tight outline-none focus-visible:ring-2 focus-visible:ring-saffron";
  return (
    <ul>
      <li>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={row}>
          University home
          <ChevronDown aria-hidden className={cn("h-4 w-4 opacity-80 transition-transform", open && "rotate-180")} />
        </button>
        {open && (
          <ul className="ml-3 mt-1 space-y-[3px] border-l border-[#FFF9EF]/30 pl-2">
            {items.map((it) => (
              <li key={it.path}><NM.Link asChild><Link to={it.path} className="block rounded-xl px-3 py-1.5 text-[13.5px] font-semibold leading-snug outline-none focus-visible:ring-2 focus-visible:ring-saffron">{it.name}{it.sub && <span className="block text-[11.5px] font-normal opacity-80">{it.sub}</span>}</Link></NM.Link></li>
            ))}
          </ul>
        )}
      </li>
    </ul>
  );
}

function LibraryTree() {
  const [grp, setGrp] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const row = "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[14.5px] font-semibold leading-tight outline-none focus-visible:ring-2 focus-visible:ring-saffron";
  return (
    <ul>
      <li>
        <NM.Link asChild><Link to="/library" className={row}>Whole library <ArrowRight aria-hidden className="h-4 w-4 opacity-80" /></Link></NM.Link>
      </li>
      {LIB_GROUPS.map((g) => {
        const open = grp === g.name;
        return (
          <li key={g.name}>
            <button type="button" aria-expanded={open} onClick={() => { setGrp(open ? null : g.name); setSub(null); }} className={row}>
              {g.name}
              <ChevronDown aria-hidden className={cn("h-4 w-4 opacity-80 transition-transform", open && "rotate-180")} />
            </button>
            {open && (
              <ul className="ml-3 mt-1 space-y-[3px] border-l border-[#FFF9EF]/30 pl-2">
                {g.slugs.map((slug) => {
                  const subj = SUBJECTS.find((x) => x.slug === slug);
                  if (!subj) return null;
                  const sOpen = sub === slug;
                  return (
                    <li key={slug}>
                      <div className="flex items-stretch gap-1">
                        <NM.Link asChild><Link to={subjectHref(subj)} className="min-w-0 flex-1 rounded-xl px-3 py-1.5 text-[13.5px] font-semibold leading-snug outline-none focus-visible:ring-2 focus-visible:ring-saffron">{subj.name}<span className="block text-[11.5px] font-normal opacity-80">{subjectCount(subj)} books</span></Link></NM.Link>
                        <button type="button" aria-expanded={sOpen} aria-label={`Show systems in ${subj.name}`} onClick={() => setSub(sOpen ? null : slug)} className="flex w-9 shrink-0 items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-saffron">
                          <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform", sOpen && "rotate-180")} />
                        </button>
                      </div>
                      {sOpen && (
                        <ul className="ml-3 mt-1 space-y-[3px] border-l border-[#FFF9EF]/30 pl-2">
                          {subj.systems.map((x) => (
                            <li key={x.id}><NM.Link asChild><Link to={`${subjectHref(subj)}?system=${x.id}`} className="block rounded-lg px-3 py-1 text-[12.5px] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-saffron">{x.name} <span className="opacity-70">· {x.books.length}</span></Link></NM.Link></li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ExpandItem({ it }: { it: MenuItem & { children: MenuItem[] } }) {
  const [open, setOpen] = useState(false);
  {
    return (
      <div>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="group flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors hover:bg-plum/[0.06] focus-visible:ring-2 focus-visible:ring-saffron">
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-semibold leading-tight text-plum">{it.name}</span>
            {it.sub && <span className="mt-0.5 block text-[12.5px] leading-snug text-plum/60">{it.sub}</span>}
          </span>
          <ChevronDown aria-hidden className={cn("mt-0.5 h-4 w-4 shrink-0 text-plum/70 transition-transform", open && "rotate-180")} />
        </button>
        {open && <ul className="ml-4 mt-1 space-y-0.5 border-l border-plum/25 pl-1.5">{it.children.map((c) => <li key={c.path}><PanelLink it={c} /></li>)}</ul>}
      </div>
    );
  }
}

function PanelLink({ it }: { it: MenuItem }) {
  if (it.children) return <ExpandItem it={it as MenuItem & { children: MenuItem[] }} />;
  return <PanelLeaf it={it} />;
}

function PanelLeaf({ it }: { it: MenuItem }) {
  const isLocked = useClosed();
  const admin = useIsAdmin();
  if (isPremiumPath(it.path) && !admin) return (
    <LockedText title={PREMIUM_TIP} tagText="Paid" className="flex items-start gap-3 px-2.5 py-2 text-[14.5px] font-semibold leading-tight text-plum">{it.name}</LockedText>
  );
  if (isLocked(it.path)) return (
    <LockedText title={isAdminOnly(it.path) ? ADMIN_TIP : undefined} tagText={isAdminOnly(it.path) ? "Admin" : undefined} className="flex items-start gap-3 px-2.5 py-2 text-[14.5px] font-semibold leading-tight text-plum">{it.name}</LockedText>
  );
  return (
    <NM.Link asChild>
      <Link to={it.path} className="group flex items-start gap-3 rounded-xl px-3 py-2 outline-none transition-colors hover:bg-plum/[0.06] focus-visible:bg-plum/[0.08] focus-visible:ring-2 focus-visible:ring-saffron">
        <span className="min-w-0">
          <span className="block text-[14.5px] font-semibold leading-tight text-plum">{it.name}{isPremiumPath(it.path) && <span className="ml-1.5 rounded-full border border-saffron px-1.5 py-px align-middle text-[9px] font-bold uppercase tracking-wider text-saffron">Paid</span>}</span>
          {it.sub && <span className="mt-0.5 block text-[12.5px] leading-snug text-plum/60">{it.sub}</span>}
        </span>
      </Link>
    </NM.Link>
  );
}

/** Desktop (lg+): a sticky top bar with mega menus covering every section. */
export function TopMenu() {
  const isLocked = useClosed();
  const { pathname } = useLocation();
  const { t } = useLang();
  const [searchOpen, setSearchOpen] = useState(false);
  const [value, setValue] = useState("");
  useEffect(() => { setValue(""); }, [pathname]);
  // Panels are positioned against the menu list but clamped inside the visible
  // bar with a comfortable gutter, so a panel never touches the side rail or a
  // window edge, whatever the window width or sidebar state.
  // Panel colours follow the page behind them: dark pages get light glass, the yellow Library gets navy, the rest get green.
  const tone = pathname === "/" || /^\/(tarot|software\/tarot)/.test(pathname) ? "dark" : pathname.startsWith("/library") ? "library" : pathname.startsWith("/university") ? "university" : "light";
  const rootRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; width: number; arrow: number } | null>(null);
  const place = (label: string) => {
    const root = rootRef.current;
    const trig = root?.querySelector<HTMLElement>(`[data-menu="${label}"]`);
    const g = TOP_MENU.find((x) => x.label === label);
    if (!root || !trig || !g) return;
    const GUTTER = 24;
    // The panel is positioned inside its own menu item, so measure from that item.
    const r = (trig.parentElement ?? root).getBoundingClientRect();
    const t = trig.getBoundingClientRect();
    const bar = barRef.current?.getBoundingClientRect() ?? r;
    const lo = Math.max(bar.left, 0) + GUTTER - r.left;
    const hi = Math.min(bar.right, window.innerWidth) - GUTTER - r.left;
    const width = Math.min(g.wide ? 760 : g.narrow ? 360 : 560, hi - lo);
    // Centre under the trigger, then keep it inside the gutters.
    const want = t.left + t.width / 2 - r.left - width / 2;
    const left = Math.max(lo, Math.min(want, hi - width));
    setPos({ left, width, arrow: Math.min(Math.max(t.left - r.left + t.width / 2 - left, 24), width - 24) });
  };
  useEffect(() => {
    const close = () => setValue("");
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, []);

  return (
    <div ref={barRef} className="pointer-events-none sticky top-[var(--dock-h,0px)] z-40 hidden h-[76px] px-4 lg:block xl:px-8">
      <div data-tone={tone} className="liquid-bar pointer-events-auto relative z-[1] mx-auto mt-2 grid h-[68px] max-w-[1240px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4">
        <Link to="/" aria-label="Astro Prophecies home" className="flex items-center gap-2.5 justify-self-start rounded-full outline-none focus-visible:ring-2 focus-visible:ring-saffron">
          <img src="/brand/emblem-v4-256.webp" alt="" width={64} height={64} className="-my-1 h-[60px] w-[60px] shrink-0 rounded-full ring-1 ring-gold/60 shadow-[0_4px_14px_-4px_rgba(0,0,0,0.5)]" />
          <img src={tone === "dark" ? "/brand/wordmark-cream.webp" : "/brand/wordmark-plum.webp"} alt="Astro Prophecies" width={360} height={64} className="hidden h-8 w-auto xl:block" />
        </Link>
        <NM.Root ref={rootRef} value={value} onValueChange={(v) => { if (v) place(v); setValue(v); }} delayDuration={120} aria-label="Sections" className="relative min-w-0 justify-self-center">
          <NM.List
            onPointerMove={(e) => { if (e.pointerType === "mouse") dockMagnify(e.currentTarget, e.clientX); }}
            onPointerLeave={(e) => dockMagnify(e.currentTarget, null)}
            className="bar-glass mx-auto flex w-fit items-center gap-3">
            {TOP_MENU.map((g) => {
              const active = groupActive(g, pathname);
              // Closed sections are inactive labels; shown only when the bar has room (they stay in the sidebar and section pills).
              if (isLocked(g.base[0])) return (
                <NM.Item key={g.label} data-dock className={g.label === "Shop" || g.label === "Business" ? "hidden 2xl:block" : isAdminOnly(g.base[0]) ? "" : "hidden min-[1400px]:block"}>
                  <LockedText tag={false} title={isAdminOnly(g.base[0]) ? ADMIN_TIP : undefined} className="group block cursor-not-allowed rounded-xl opacity-80 outline-none">
                    <DockFace label={g.label} locked />
                  </LockedText>
                </NM.Item>
              );
              if (g.link) return (
                <NM.Item key={g.label} data-dock>
                  <NM.Link asChild active={active}>
                    <Link to={g.link} aria-current={active ? "page" : undefined} aria-label={g.label}
                      className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-saffron">
                      <DockFace label={g.label} active={active} />
                    </Link>
                  </NM.Link>
                </NM.Item>
              );
              return (
                <NM.Item key={g.label} value={g.label} data-dock className="relative">
                  <NM.Trigger data-menu={g.label} aria-label={g.label}
                    className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                  >
                    <DockFace label={g.label} active={active} />
                  </NM.Trigger>
                  <NM.Content
                    className={cn(
                      "absolute top-full z-50 mt-1 origin-top rounded-[28px] glass-panel lens-panel p-3 dock-panel shadow-[0_24px_48px_-20px_hsl(var(--plum)/0.45)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:fade-in data-[state=open]:zoom-in-[0.98]",
                    )}
                    data-tone={tone}
                    style={pos ? { left: pos.left, width: pos.width } : { left: 0, width: g.wide ? 760 : g.narrow ? 360 : 560 }}
                  >
                    <div aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
                    <>
                    <div className={cn("dock-grid grid gap-x-2 gap-y-1", g.scroll && "max-h-[min(70vh,34rem)] overflow-y-auto", g.cols.length === 3 ? "grid-cols-3" : g.cols.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
                      {g.cols.map((c, i) => (
                        <div key={i}>
                          {c.heading && <p className="eyebrow px-2.5 pb-1 pt-1 text-gold">{c.heading}</p>}
                          {c.uniTree ? <UniversityTree items={c.items} /> : c.tree ? <LibraryTree /> : <ul>{c.items.map((it) => <li key={it.path}><PanelLink it={it} /></li>)}</ul>}
                        </div>
                      ))}
                    </div>
                    {g.cta && (
                      <NM.Link asChild>
                        <Link to={g.cta.path} className="mt-2 flex items-center justify-between rounded-xl bg-cosmic px-4 py-2.5 text-sm font-semibold text-cream outline-none transition-colors hover:bg-cosmic-deep focus-visible:ring-2 focus-visible:ring-saffron">
                          {g.cta.label} <ArrowRight className="h-4 w-4 text-gold-soft" aria-hidden />
                        </Link>
                      </NM.Link>
                    )}
                    </>
                  </NM.Content>
                </NM.Item>
              );
            })}
          </NM.List>
        </NM.Root>
        <div className="flex shrink-0 items-center gap-1 justify-self-end">
          <LanguageMenu bar />
          <button onClick={() => setSearchOpen(true)} aria-label={t("nav.search")} title={t("nav.search")} className="bar-plate rounded-full p-2 text-[color:var(--bar-ink)] transition-colors hover:bg-white/60">
            <Search className="h-5 w-5" aria-hidden />
          </button>
          <Link to="/account" aria-label={t("nav.myCharts")} title={t("nav.myCharts")} className="bar-plate rounded-full p-2 text-[color:var(--bar-ink)] transition-colors hover:bg-white/60">
            <Bookmark className="h-5 w-5" aria-hidden />
          </Link>
          <div className="ml-1"><AccountMenu /></div>
          <Link to="/software/astrology" className="btn-saffron ml-1 hidden !px-4 !py-2 text-sm 2xl:inline-flex"><Sparkles className="h-4 w-4" aria-hidden /> {t("nav.freeKundli")}</Link>
        </div>
      </div>
      {searchOpen && <Suspense fallback={null}><SearchDialog open={searchOpen} setOpen={setSearchOpen} /></Suspense>}
    </div>
  );
}

const PILLS: [string, string][] = [
  ["Home", "/"], ["Software", "/software"], ["Astrology", "/software/astrology"], ["Matching", "/software/matching"], ["Prashna", "/software/prashna"],
  ["Numerology", "/software/numerology"], ["Vastu", "/software/vastu"], ["Calculators", "/calculators"], ["Chakras", "/chakras"], ["Panchang", "/panchang"], ["Tarot", "/software/tarot"],
  ["Remedies", "/remedies"], ["Consult", "/consult"], ["Student's Corner", "/university"], ["Library", "/library"], ["Puja & Homam", "/puja-homam"], ["For Astrologers", "/astrologers/enroll"],
  ["Shop", "/shop"], ["Business", "/business"], ["Famous", "/famous"],
];

/** Phones and tablets: a swipeable row of section pills under the header bar. */
export function MobileSectionRow() {
  const isLocked = useClosed();
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[aria-current=page]");
    const nav = ref.current;
    if (el && nav) nav.scrollTo({ left: el.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft - (nav.clientWidth - el.offsetWidth) / 2, behavior: "auto" });
  }, [pathname]);
  return (
    <nav ref={ref} aria-label="Sections" className="flex h-11 items-center gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:px-5 [&::-webkit-scrollbar]:hidden">
      {PILLS.map(([label, to]) => isLocked(to) ? (
        <LockedText key={to} tag={false} title={isAdminOnly(to) ? ADMIN_TIP : undefined} className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] font-semibold text-plum">{label}</LockedText>
      ) : (
        <NavLink key={to} to={to} end={to === "/"}
          className={({ isActive }) => cn("shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] font-semibold transition-colors",
            isActive ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10 hover:text-plum")}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
