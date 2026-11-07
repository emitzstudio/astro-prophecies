import { lazy, Suspense, useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { AccountMenu } from "@/components/account/AccountParts";
import { Search, Menu, ChevronDown, Bookmark, Languages, Check, Sparkles, PanelLeftClose } from "lucide-react";
import { LANGS, useLang } from "@/lib/i18n";
import { REALMS } from "@/data/realms";
import { CALCULATORS } from "@/data/calculators";
import { CHAKRAS, chakraHref, chakraLabel } from "@/data/chakras";
import { LockedText } from "@/components/Locked";
import { isLocked as isHardLocked } from "@/config/locked";
import { isAdminOnly, isPremiumPath, PREMIUM_TIP } from "@/config/access";
import { useIsAdmin } from "@/components/RequireAdmin";
import { RealmIcon } from "@/components/RealmIcon";
const SearchDialog = lazy(() => import("./SearchDialog").then((m) => ({ default: m.SearchDialog })));
import { SUBJECTS, subjectHref } from "@/data/shelves";
import { MobileSectionRow } from "./TopMenu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className, compact }: { light?: boolean; className?: string; compact?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <img src="/brand/emblem-v4-256.webp" alt={compact ? "Astro Prophecies" : ""} width={56} height={56} className="h-14 w-14 shrink-0 rounded-full ring-1 ring-gold/40" />
      {!compact && <img
        src={light ? "/brand/wordmark-cream.webp" : "/brand/wordmark-plum.webp"}
        alt="Astro Prophecies"
        width={360}
        height={64}
        className="h-6 w-auto max-sm:h-5"
      />}
    </span>
  );
}

export function LanguageMenu({ full, iconOnly, bar }: { full?: boolean; iconOnly?: boolean; bar?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const cur = LANGS.find((l) => l.code === lang)!;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold text-plum transition-colors hover:bg-muted", bar && "bar-plate text-[color:var(--bar-ink)] hover:bg-white/60", full && "w-full justify-between rounded-lg border border-gold/40 px-3")}
        aria-label={`${t("lang.label")}: ${cur.native}`}
      >
        <span className="flex items-center gap-1.5"><Languages className="h-5 w-5" aria-hidden />{!iconOnly && <span className={cn(!full && "hidden md:inline")}>{cur.native}</span>}</span>
        {!iconOnly && <ChevronDown className="h-3.5 w-3.5" aria-hidden />}
      </PopoverTrigger>
      <PopoverContent align={iconOnly ? "start" : "end"} side={iconOnly ? "right" : bar ? "bottom" : "top"} className="w-64 border-gold/40 bg-cream p-2">
        <p className="eyebrow px-2 pb-1 pt-1 text-magenta">{t("lang.label")}</p>
        <ul role="listbox" aria-label={t("lang.label")} data-no-translate>
          {LANGS.map((l) => (
            <li key={l.code}>
              <button
                role="option"
                aria-selected={l.code === lang}
                lang={l.code}
                onClick={() => { setLang(l.code); setOpen(false); }}
                className={cn("flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm text-plum hover:bg-muted", l.code === lang && "bg-muted font-semibold")}
              >
                <span>{l.native} <span className="text-xs text-plum/55">· {l.label}</span></span>
                {l.code === lang && <Check className="h-4 w-4 text-magenta" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-gold/30 px-2 pt-2 text-[11px] leading-snug text-plum/60">{t("lang.note")}</p>
      </PopoverContent>
    </Popover>
  );
}

/** Sidebar groups. Items reuse realm icons; "Free Kundli" is the one call to action. */
const r = (id: string) => REALMS.find((x) => x.id === id)!;
export const NAV_GROUPS: { label: string; items: { name: string; path: string; icon: string }[] }[] = [
  { label: "Software", items: [
    { name: "All software", path: "/software", icon: "monitor" },
    { name: "Astrology Studio", path: "/software/astrology", icon: "monitor" },
    { name: "Varshaphal", path: "/software/varshaphal", icon: "sun" },
    { name: "Lal Kitab", path: "/software/lalkitab", icon: "leaf" },
    { name: "Match Making", path: "/software/matching", icon: r("matching").icon },
    { name: "Prashna", path: "/software/prashna", icon: r("prashna").icon },
    { name: "KP System", path: "/software/kp", icon: r("kp").icon },
    { name: "Nadi", path: "/software/nadi", icon: r("nadi").icon },
    { name: "Numerology", path: "/software/numerology", icon: "hash" },
    { name: "Vastu & Feng Shui", path: "/software/vastu", icon: "home" },
    { name: "Tarot", path: "/software/tarot", icon: "cards" },
    { name: "Graphology", path: "/software/graphology", icon: "spline" },
    { name: "Palmistry", path: "/software/palmistry", icon: "hand" },
    { name: "Western", path: "/software/western", icon: "sun" },
    { name: "Chinese BaZi", path: "/software/chinese", icon: "yin" },
    { name: "Hellenistic", path: "/software/hellenistic", icon: "column" },
    { name: "My saved charts", path: "/account", icon: "book" },
  ] },
  { label: "Free Tools", items: [
    { name: "All calculators", path: "/calculators", icon: "compass" },
    ...CALCULATORS.map((c) => ({ name: c.name, path: `/calculators/${c.slug}`, icon: c.icon })),
    { name: "Panchang & Muhurta", path: "/panchang", icon: r("panchang").icon },
    { name: "Remedies Centre", path: "/remedies", icon: r("remedies").icon },
    { name: "Combination Finder", path: "/software/astrology?tab=finder", icon: r("research").icon },
    { name: "Famous Charts", path: "/famous", icon: r("famous").icon },
    { name: "Countries & States", path: "/nations", icon: "column" },
    { name: "Political Parties", path: "/parties", icon: "column" },
    { name: "Reports (A4, sign-in)", path: "/reports", icon: "book" },
  ] },
  { label: "Consult", items: [
    { name: "Ask AI Astrologer", path: "/chat?with=ai", icon: "sparkles" },
    { name: "Ask Human Astrologer", path: "/chat?with=human", icon: r("consult").icon },
  ] },
  { label: "Student's Corner", items: [
    { name: "University of Astro Prophecies", path: "/university", icon: r("learn").icon },
    { name: "Certificate courses", path: "/university/courses?type=certificate", icon: "book" },
    { name: "Diploma courses", path: "/university/courses?type=diploma", icon: "badge" },
    { name: "PG Diplomas", path: "/university/courses?type=pg-diploma", icon: "cap" },
    { name: "Sample certificates", path: "/university/certificates", icon: "badge" },
    { name: "Admissions & fees", path: "/university/admissions", icon: "help" },
  ] },
  { label: "Library", items: [
    { name: "The Library", path: "/library", icon: "book" },
    ...SUBJECTS.map((s) => ({ name: s.name, path: subjectHref(s), icon: "book" })),
  ] },
  { label: "Puja & Homam", items: [
    { name: "Puja & Homam home", path: "/puja-homam", icon: r("puja-homam").icon },
    { name: "Book a puja or homam", path: "/puja-homam/pujas", icon: "flame" },
    { name: "Chadhava", path: "/puja-homam/chadhava", icon: "flower" },
    { name: "Pandit at home", path: "/puja-homam/pandit", icon: "users" },
    { name: "My bookings", path: "/puja-homam/bookings", icon: "book" },
  ] },
  { label: "Shop", items: [
    { name: "Shop", path: "/shop", icon: r("shop").icon },
    { name: "Business (B2B)", path: "/business", icon: r("business").icon },
  ] },
  { label: "For Astrologers", items: [
    { name: "Enroll as an Astrologer", path: "/astrologers/enroll", icon: r("enroll").icon },
  ] },
];

function useSearchHotkey() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return [open, setOpen] as const;
}

function NavGroups({ onPick, collapsed }: { onPick?: () => void; collapsed?: boolean }) {
  const admin = useIsAdmin();
  const isLocked = (p: string) => isHardLocked(p) || (isAdminOnly(p) && !admin) || (isPremiumPath(p) && !admin);
  return (
    <div className={collapsed ? "space-y-3" : "space-y-5"}>
      {NAV_GROUPS.map((g) => (
        <div key={g.label}>
          {collapsed
            ? <div aria-hidden className="mx-auto mb-2 h-px w-8 bg-gold/40" />
            : <div className="eyebrow mb-1.5 px-3 text-gold">{g.label}</div>}
          <ul className="space-y-0.5">
            {g.label === "Free Tools" && (
              <li>
                {collapsed ? (
                  <NavLink to="/chakras" onClick={onPick} title="Chakras" aria-label="Chakras"
                    className={({ isActive }) => cn("flex items-center justify-center rounded-lg px-0 py-2 text-plum/85 hover:bg-sidebar-accent hover:text-plum", isActive && "bg-sidebar-accent text-plum")}>
                    <RealmIcon name="orbit" className="h-5 w-5 shrink-0 text-gold" />
                  </NavLink>
                ) : (
                  <details className="group/chakra">
                    <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-lg px-3 py-[7px] text-[14.5px] font-medium text-plum/85 hover:bg-sidebar-accent hover:text-plum [&::-webkit-details-marker]:hidden">
                      <RealmIcon name="orbit" className="h-[18px] w-[18px] shrink-0 text-gold" />
                      <span className="flex-1">Chakras</span>
                      <ChevronDown aria-hidden className="h-3.5 w-3.5 text-gold transition-transform group-open/chakra:rotate-180" />
                    </summary>
                    <ul className="mb-1 ml-9 max-h-72 overflow-y-auto border-l border-gold/30 pl-2">
                      {CHAKRAS.map((c) => (
                        <li key={c.slug}>
                          <Link to={chakraHref(c)} onClick={onPick} className="block truncate py-1 text-[13px] text-plum/80 hover:text-saffron-deep">{chakraLabel(c)}</Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            )}
            {g.items.map((it) => (
              <li key={it.path}>
                {isLocked(it.path) ? (
                  <LockedText tag={!collapsed} title={isPremiumPath(it.path) ? PREMIUM_TIP : isAdminOnly(it.path) ? "Restricted: administrator only" : undefined} tagText={isPremiumPath(it.path) ? "Paid" : isAdminOnly(it.path) ? "Admin" : undefined} className={cn("flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[14.5px] font-medium text-plum", collapsed && "justify-center px-0 py-2")}>
                    <RealmIcon name={it.icon} className={cn("shrink-0 text-gold", collapsed ? "h-5 w-5" : "h-[18px] w-[18px]")} />
                    {!collapsed && <span className="flex-1">{it.name}</span>}
                  </LockedText>
                ) : (
                <NavLink
                  to={it.path}
                  end={it.path === "/puja-homam" || it.path === "/calculators"}
                  onClick={onPick}
                  title={collapsed ? it.name : undefined}
                  aria-label={collapsed ? it.name : undefined}
                  className={({ isActive }) => cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[14.5px] font-medium text-plum/85 transition-colors hover:bg-sidebar-accent hover:text-plum",
                    collapsed && "justify-center px-0 py-2",
                    isActive && "bg-sidebar-accent font-semibold text-plum before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-saffron",
                  )}
                >
                  <RealmIcon name={it.icon} className={cn("shrink-0 text-gold transition-colors group-hover:text-saffron-deep", collapsed ? "h-5 w-5" : "h-[18px] w-[18px]")} />
                  {!collapsed && it.name}
                </NavLink>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export const SIDEBAR_WIDE = 248;

/** Desktop: a fixed left rail with grouped realms. Minimising hides it completely; the top bar then shows the button to bring it back. */
export function SiteSidebar({ collapsed = false, onToggle }: { collapsed?: boolean; onToggle?: () => void }) {
  const [searchOpen, setSearchOpen] = useSearchHotkey();
  const { t } = useLang();
  return (
    <aside aria-label="Site" aria-hidden={collapsed || undefined} inert={collapsed || undefined} style={{ width: SIDEBAR_WIDE }}
      className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-gold/30 bg-sidebar transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none lg:flex",
        collapsed && "invisible -translate-x-full")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-plum focus:px-3 focus:py-2 focus:text-cream">Skip to content</a>
      <div className="px-4 pb-3 pt-5">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" aria-label="Astro Prophecies home" className="block min-w-0"><Logo /></Link>
          <button onClick={onToggle} aria-expanded={!collapsed} aria-label="Hide sidebar" title="Hide sidebar"
            className="shrink-0 rounded-lg p-1.5 text-plum/60 transition-colors hover:bg-sidebar-accent hover:text-plum">
            <PanelLeftClose className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <button
          onClick={() => setSearchOpen(true)}
          className="mt-5 flex w-full items-center gap-2 rounded-lg border border-input bg-white px-3 py-2 text-left text-sm text-plum/55 transition-colors hover:border-saffron/60"
          aria-label={`${t("nav.search")} (Ctrl+K)`}
        >
          <Search className="h-4 w-4" aria-hidden /> <span className="flex-1">{t("nav.search")}</span>
          <kbd className="rounded border border-border bg-muted px-1.5 text-[10px] font-semibold text-plum/60">Ctrl K</kbd>
        </button>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 pt-2 [scrollbar-width:thin]">
        <NavGroups />
      </nav>
      <div className="space-y-2 border-t border-gold/30 px-3 py-3">
        <Link to="/software/astrology" className="btn-saffron w-full !py-2.5"><Sparkles className="h-4 w-4" aria-hidden /> {t("nav.freeKundli")}</Link>
        <div className="flex items-center gap-1">
          <Link to="/account" className="flex flex-1 items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold text-plum hover:bg-muted">
            <Bookmark className="h-4 w-4" aria-hidden /> {t("nav.myCharts")}
          </Link>
          <LanguageMenu />
        </div>
      </div>
      {searchOpen && <Suspense fallback={null}><SearchDialog open={searchOpen} setOpen={setSearchOpen} /></Suspense>}
    </aside>
  );
}

/** Phones and tablets: a slim top bar plus a swipeable section row; the full grouped menu opens in a sheet. */
export function SiteHeader() {
  const [searchOpen, setSearchOpen] = useSearchHotkey();
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useLang();
  return (
    <header className="sticky top-[var(--dock-h,0px)] z-40 border-b border-gold/30 bg-cream/90 backdrop-blur-md lg:hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-plum focus:px-3 focus:py-2 focus:text-cream">Skip to content</a>
      <div className="flex h-[60px] items-center gap-2 px-3 sm:px-6">
        <Link to="/" aria-label="Astro Prophecies home" className="min-w-0 shrink"><Logo /></Link>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button onClick={() => setSearchOpen(true)} className="rounded-full p-2.5 text-plum transition-colors hover:bg-muted" aria-label={t("nav.search")}>
            <Search className="h-5 w-5" />
          </button>
          <div className="hidden sm:block"><LanguageMenu /></div>
          <AccountMenu />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger className="rounded-full p-2.5 text-plum hover:bg-muted" aria-label={t("nav.menu")}>
              <Menu className="h-6 w-6" />
            </SheetTrigger>
            <SheetContent side="left" className="w-[86vw] max-w-sm overflow-y-auto bg-sidebar p-4">
              <SheetHeader className="text-left"><SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle><Logo /></SheetHeader>
              <div className="mt-5 space-y-5">
                <Link to="/software/astrology" onClick={() => setMenuOpen(false)} className="btn-saffron w-full"><Sparkles className="h-4 w-4" aria-hidden /> {t("nav.freeKundli")}</Link>
                <NavGroups onPick={() => setMenuOpen(false)} />
                <LanguageMenu full />
                <div className="flex gap-4 border-t border-gold/30 pt-4 text-sm">
                  <Link to="/account" onClick={() => setMenuOpen(false)} className="font-semibold text-plum">{t("nav.myCharts")}</Link>
                  <Link to="/legal" onClick={() => setMenuOpen(false)} className="font-semibold text-plum">{t("nav.legal")}</Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <MobileSectionRow />
      {searchOpen && <Suspense fallback={null}><SearchDialog open={searchOpen} setOpen={setSearchOpen} /></Suspense>}
    </header>
  );
}
