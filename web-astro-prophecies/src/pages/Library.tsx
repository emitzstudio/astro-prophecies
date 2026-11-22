import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, BookMarked, ExternalLink, Library as LibraryIcon, List, Lock, Minus, Moon, Plus, ScrollText, Search, Sun, X } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { LIBRARY, LIBRARY_CATEGORIES, STATUS_LABEL, bookBySlug, type Edition, type EditionBlock, type LibraryBook, type LibraryCategoryId } from "@/data/library";
import { useLocalState } from "@/lib/storage";
import NotFound from "./NotFound";
import { SubjectCards } from "./LibrarySubjects";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const STATUS_STYLE = {
  full: "bg-teal/15 text-teal",
  scan: "bg-gold/25 text-plum",
  copyright: "bg-plum/10 text-plum/75",
} as const;

/** Lower-cased words of a book used by the shelf search. */
const haystack = (b: LibraryBook) => `${b.title} ${b.author} ${b.year ?? ""} ${b.note} ${LIBRARY_CATEGORIES.find((c) => c.id === b.category)?.name ?? ""}`.toLowerCase();
function searchLibrary(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length ? LIBRARY.filter((b) => { const h = haystack(b); return words.every((w) => h.includes(w)); }) : [];
}

/** Sub-navigation in the Shop pill style: filled maroon active pill, with a search icon at the end. */
function LibraryBar({ active }: { active: LibraryCategoryId | "all" | "search" }) {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const q = pathname === "/library" ? params.get("q") ?? "" : "";
  const [open, setOpen] = useState(!!q);
  const [text, setText] = useState(q);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setText(q); if (q) setOpen(true); }, [q]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  const go = (v: string) => navigate(v.trim() ? `/library?q=${encodeURIComponent(v)}` : "/library", { replace: pathname === "/library" && !!q });
  return (
    <div className="sticky top-[var(--nav-h)] z-20 border-b border-gold/30 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1320px] items-center gap-2 px-4 py-2 sm:px-6">
        {open ? (
          <form role="search" onSubmit={(e) => { e.preventDefault(); go(text); }} className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="library-q" className="sr-only">Search the library</label>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
              <input id="library-q" ref={inputRef} type="search" value={text} placeholder="Search books, authors, subjects…" autoComplete="off"
                onChange={(e) => { setText(e.target.value); if (pathname === "/library") go(e.target.value); }}
                onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); setText(""); if (q) navigate("/library"); } }}
                className="h-9 w-full rounded-full border border-gold/50 bg-white pl-9 pr-3 text-sm text-plum outline-none placeholder:text-plum/45 focus:border-saffron focus:ring-2 focus:ring-saffron/30 [&::-webkit-search-cancel-button]:hidden" />
            </div>
            <button type="button" aria-label="Close search" onClick={() => { setOpen(false); setText(""); if (q) navigate("/library"); }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-plum/70 transition-colors hover:bg-plum/10 hover:text-plum"><X className="h-4 w-4" aria-hidden /></button>
          </form>
        ) : (
          <>
            <nav aria-label="Library shelves" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[{ id: "all", name: "All shelves" }, ...LIBRARY_CATEGORIES].map((c) => (
                <Link key={c.id} to={c.id === "all" ? "/library" : `/library?shelf=${c.id}`} aria-current={active === c.id ? "page" : undefined}
                  className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition-colors", active === c.id ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10 hover:text-plum")}>
                  {c.name.replace(" (Krishnamurti Paddhati)", "")}
                </Link>
              ))}
            </nav>
            <button type="button" onClick={() => setOpen(true)} aria-label="Search the library" title="Search the library"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-white text-plum transition-colors hover:border-saffron hover:text-saffron-deep">
              <Search className="h-4 w-4" aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Spine({ book, large = false }: { book: LibraryBook; large?: boolean }) {
  const tone = book.status === "full" ? "from-[#0A5A8A] to-[#012A44]" : book.status === "scan" ? "from-[#0A5A8A] to-[#012A44]" : "from-[#0A5A8A] to-[#012A44]";
  return (
    <div aria-hidden className={cn("relative flex shrink-0 flex-col justify-between overflow-hidden rounded-r-md rounded-l-sm bg-gradient-to-br p-2 shadow-[4px_6px_14px_-6px_rgba(40,10,30,0.55)] ring-1 ring-gold/40", large ? "h-64 w-44 p-4" : "h-28 w-20", tone)}>
      <span className="absolute inset-y-0 left-1.5 w-px bg-gold/50" />
      <span className={cn("pl-2 font-display font-semibold", large ? "text-xl" : "text-[10px]")}><span className=" leading-tight text-gold-soft line-clamp-4">{book.title}</span></span>
      <span className={cn("pl-2 uppercase", large ? "text-xs" : "text-[8px]")}><span className=" tracking-wider text-cream/70 line-clamp-2">{book.author.split(" (")[0]}</span></span>
    </div>
  );
}

function BookCard({ book }: { book: LibraryBook }) {
  return (
    <li>
      <Link to={`/library/${book.slug}`} className="card-cream group flex h-full gap-4 p-4 transition-transform hover:-translate-y-0.5">
        <Spine book={book} />
        <div className="min-w-0 flex-1">
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_STYLE[book.status])}>
            {book.status === "full" ? <BookOpen className="h-3 w-3" aria-hidden /> : book.status === "scan" ? <ScrollText className="h-3 w-3" aria-hidden /> : <Lock className="h-3 w-3" aria-hidden />}
            {STATUS_LABEL[book.status]}
          </span>
          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-plum group-hover:text-magenta">{book.title}</h3>
          <p className="text-sm text-plum/70">{book.author}{book.year ? ` · ${book.year}` : ""}</p>
          <p className="mt-1.5 line-clamp-2 text-sm text-plum/80">{book.note}</p>
        </div>
      </Link>
    </li>
  );
}

export function LibraryHub() {
  const [params] = useSearchParams();
  const shelf = (LIBRARY_CATEGORIES.find((c) => c.id === params.get("shelf"))?.id ?? "all") as LibraryCategoryId | "all";
  const cats = shelf === "all" ? LIBRARY_CATEGORIES : LIBRARY_CATEGORIES.filter((c) => c.id === shelf);
  const full = LIBRARY.filter((b) => b.status === "full");
  const q = params.get("q")?.trim() ?? "";
  const hits = useMemo(() => searchLibrary(q), [q]);
  return (
    <PageShell title="Library" realm="realm-library">
      <PageHeader title="The Library" crumbs={[{ label: "Home", to: "/" }]}
        subtitle="The classic books of jyotisha, KP, horary, numerology, Vastu, Chinese astrology and tarot, plus the ephemerides and panchangs astrologers work from, gathered on one set of shelves. Public-domain works can be read here in full; books still under copyright are listed for reference so you can find a proper edition." />
      <LibraryBar active={q ? "search" : shelf} />
      <Container className="space-y-12 py-10">
        {q ? (
          <section aria-labelledby="results" aria-live="polite">
            <div className="mb-4 flex items-end justify-between gap-3 border-b border-gold/30 pb-2">
              <h2 id="results" className="font-display text-2xl font-semibold text-plum sm:text-3xl">Results for “{q}”</h2>
              <span className="eyebrow text-saffron-deep">{hits.length} book{hits.length === 1 ? "" : "s"}</span>
            </div>
            {hits.length ? (
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{hits.map((b) => <BookCard key={b.slug} book={b} />)}</ul>
            ) : (
              <p className="rounded-xl border border-gold/30 bg-white/70 p-4 text-plum/75">No books match. Try an author (Lahiri, Waite, Krishnamurti) or a subject such as panchang, ephemeris or tarot. <Link to="/library" className="font-semibold text-saffron-deep hover:underline">Browse all shelves</Link></p>
            )}
          </section>
        ) : <>
        {shelf === "all" && <SubjectCards />}
        {shelf === "all" && full.length > 0 && (
          <section aria-labelledby="read-now" className="band-cosmic relative overflow-hidden rounded-2xl p-6 sm:p-8">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_90%_0%,hsl(var(--gold)/0.22),transparent_55%)]" />
            <p className="eyebrow relative text-gold-soft">Read online now</p>
            <h2 id="read-now" className="relative mt-1 font-display text-3xl font-semibold text-cream">Open on the reading desk</h2>
            <ul className="relative mt-5 grid gap-4 md:grid-cols-2">
              {full.map((b) => (
                <li key={b.slug}>
                  <Link to={`/library/${b.slug}/read`} className="flex items-center gap-4 rounded-xl border border-gold/30 bg-cosmic-deep/50 p-4 transition-colors hover:border-gold">
                    <Spine book={b} />
                    <span className="min-w-0">
                      <span className="block font-display text-xl font-semibold text-cream">{b.title}</span>
                      <span className="block text-sm text-cream/75">{b.author} · {b.year}</span>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-soft">Start reading <ArrowRight className="h-4 w-4" aria-hidden /></span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {cats.map((c) => (
          <section key={c.id} aria-labelledby={`shelf-${c.id}`}>
            <div className="mb-4 flex items-end justify-between gap-3 border-b border-gold/30 pb-2">
              <h2 id={`shelf-${c.id}`} className="font-display text-2xl font-semibold text-plum sm:text-3xl">{c.name}</h2>
              <span className="eyebrow text-saffron-deep">{c.realm}</span>
            </div>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {LIBRARY.filter((b) => b.category === c.id).map((b) => <BookCard key={b.slug} book={b} />)}
            </ul>
          </section>
        ))}
        </>}
        <p className="rounded-xl border border-gold/30 bg-white/70 p-4 text-sm text-plum/75">
          <strong className="text-plum">About these shelves.</strong> We only publish texts that are in the public domain, reproduced as published. For books still under copyright we give a short note of our own and a link to find editions; please buy or borrow them so authors and translators are supported.
        </p>
      </Container>
    </PageShell>
  );
}

export function LibraryBookPage() {
  const { slug = "" } = useParams();
  const book = bookBySlug(slug);
  if (!book) return <NotFound />;
  const cat = LIBRARY_CATEGORIES.find((c) => c.id === book.category)!;
  return (
    <PageShell title={book.title} realm="realm-library">
      <PageHeader title={book.title} crumbs={[{ label: "Library", to: "/library" }, { label: cat.name.replace(" (Krishnamurti Paddhati)", ""), to: `/library?shelf=${cat.id}` }]}
        subtitle={`${book.author}${book.year ? ` · ${book.year}` : ""}`} />
      <LibraryBar active={book.category} />
      <Container className="grid gap-8 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="flex justify-center lg:block"><Spine book={book} large /></div>
        <div className="max-w-2xl space-y-6">
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLE[book.status])}>{STATUS_LABEL[book.status]}</span>
          <p className="text-lg text-plum">{book.note}</p>
          <div className="card-cream p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-plum">{book.status === "copyright" ? <Lock className="h-5 w-5 text-plum/60" aria-hidden /> : <BookMarked className="h-5 w-5 text-saffron" aria-hidden />} {book.status === "full" ? "On this site" : "Why the text isn't here"}</h2>
            <p className="mt-2 text-sm leading-relaxed text-plum/80">{book.rights}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {book.status === "full" && <Link to={`/library/${book.slug}/read`} className="btn-saffron"><BookOpen className="h-4 w-4" aria-hidden /> Start reading</Link>}
            {book.related && <Link to={book.related.to} className="btn-outline-plum">{book.related.label} <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
            {book.links?.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="btn-outline-plum">{l.label} <ExternalLink className="h-4 w-4" aria-hidden /></a>
            ))}
          </div>
          <Link to={`/library?shelf=${book.category}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron-deep hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> More on the {cat.name.replace(" (Krishnamurti Paddhati)", "")} shelf</Link>
        </div>
      </Container>
    </PageShell>
  );
}

// ---------- reader ----------
/** Renders the edition's light markup: *italic* and **bold**. */
function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const s = m[0];
    parts.push(s.startsWith("**") ? <strong key={k++}>{s.slice(2, -2)}</strong> : <em key={k++}>{s.slice(1, -1)}</em>);
    last = m.index + s.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
const plain = (s: string) => s.replace(/\*+/g, "");
const tidy = (s: string) => plain(s).replace(/^§ ?(\d+)\.\s*/, "§ $1. ");
const isMinorHeading = (b: EditionBlock) => b.t === "p" && b.x.length < 40 && !/[.,;:]$/.test(b.x) && /^[A-Z]/.test(b.x) && b.x.split(" ").length <= 5;

interface Prefs { size: number; night: boolean }
interface Place { chapter: number; y: number }

export function LibraryReader() {
  const { slug = "" } = useParams();
  const book = bookBySlug(slug);
  const [ed, setEd] = useState<Edition | null>(null);
  const [err, setErr] = useState(false);
  const [prefs, setPrefs] = useLocalState<Prefs>("ap.library.prefs.v1", { size: 19, night: false });
  const [places, setPlaces] = useLocalState<Record<string, Place>>("ap.library.places.v1", {});
  const [params, setParams] = useSearchParams();
  const [tocOpen, setTocOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const restored = useRef(false);

  useEffect(() => {
    if (!book?.edition) return;
    let live = true;
    fetch(book.edition).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d: Edition) => live && setEd(d)).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [book?.edition]);

  const saved = places[slug];
  const chapterIdx = Math.min(Math.max(Number(params.get("ch") ?? saved?.chapter ?? 0) || 0, 0), (ed?.chapters.length ?? 1) - 1);
  const chapter = ed?.chapters[chapterIdx];
  const headings = useMemo(() => {
    if (!chapter) return [];
    const seen = new Set<string>();
    const out: { label: string; i: number; minor: boolean }[] = [];
    let suit = "";
    chapter.blocks.forEach((b, i) => {
      if (b.t === "h") {
        const label = tidy(b.x);
        const m = /^(?:THE SUIT OF )?(WANDS|CUPS|SWORDS|PENTACLES)\.?$/.exec(label);
        suit = m ? m[1][0] + m[1].slice(1).toLowerCase() : "";
        if (/^(PART [IVX]+|§ ?\d+\.?)$/.test(label) || seen.has(label)) return;
        seen.add(label);
        out.push({ label, i, minor: false });
      } else if (isMinorHeading(b)) out.push({ label: suit ? `${plain(b.x)} of ${suit}` : plain(b.x), i, minor: true });
    });
    return out;
  }, [chapter]);

  // restore scroll once, then remember where the reader is
  useEffect(() => {
    if (!ed || restored.current) return;
    restored.current = true;
    if (!params.get("ch") && saved) setTimeout(() => window.scrollTo(0, saved.y), 80);
  }, [ed, params, saved]);
  useEffect(() => {
    if (!ed) return;
    let t = 0;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? h.scrollTop / max : 0);
      window.clearTimeout(t);
      t = window.setTimeout(() => setPlaces((p) => ({ ...p, [slug]: { chapter: chapterIdx, y: Math.round(window.scrollY) } })), 400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => { window.removeEventListener("scroll", onScroll); window.clearTimeout(t); };
  }, [ed, chapterIdx, slug, setPlaces]);

  if (!book || book.status !== "full") return <NotFound />;
  const go = (i: number) => { setParams({ ch: String(i) }); setTocOpen(false); setPlaces((p) => ({ ...p, [slug]: { chapter: i, y: 0 } })); window.scrollTo(0, 0); };
  const jump = (i: number) => { setTocOpen(false); document.getElementById(`b-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const toc = ed && (
    <nav aria-label="Contents" className="space-y-1 text-sm">
      <p className="eyebrow mb-2 text-saffron-deep">Contents</p>
      {ed.chapters.map((c, i) => (
        <div key={c.id}>
          <button onClick={() => go(i)} aria-current={i === chapterIdx ? "true" : undefined}
            className={cn("w-full rounded-lg px-2.5 py-1.5 text-left font-semibold", i === chapterIdx ? "bg-plum text-cream" : "text-plum/80 hover:bg-plum/10")}>{c.title}</button>
          {i === chapterIdx && headings.length > 0 && (
            <ul className="my-1 max-h-[50vh] space-y-0.5 overflow-y-auto border-l border-gold/40 pl-2">
              {headings.map((h) => <li key={h.i}><button onClick={() => jump(h.i)} className={cn("w-full rounded px-2 py-1 text-left text-xs hover:bg-plum/5 hover:text-plum", h.minor ? "pl-4 text-plum/60" : "font-semibold text-plum/80")}>{h.label}</button></li>)}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );

  return (
    <PageShell title={`${book.title} · Library`} realm="realm-library" disclaimer={disclaim("Classic texts are reproduced for study as published. Tarot is offered as a tool for reflection, not prediction.")}>
      <div className="fixed inset-x-0 top-0 z-[60] h-1 bg-transparent" aria-hidden><div className="h-full bg-gradient-to-r from-saffron to-magenta" style={{ width: `${progress * 100}%` }} /></div>
      <div className="sticky top-[var(--nav-h)] z-20 border-b border-gold/30 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1320px] items-center gap-2 px-4 py-2 sm:px-6">
          <Link to={`/library/${book.slug}`} className="rounded-lg p-2 text-plum hover:bg-plum/10" aria-label="Back to book details"><ArrowLeft className="h-4 w-4" /></Link>
          <button onClick={() => setTocOpen(true)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-plum hover:bg-plum/10 lg:hidden"><List className="h-4 w-4" aria-hidden /> Contents</button>
          <p className="min-w-0 flex-1 truncate text-sm text-plum/80"><span className="font-semibold text-plum">{book.title}</span>{chapter && <span className="hidden sm:inline"> · {chapter.title}</span>}</p>
          <div className="flex items-center rounded-full border border-gold/40" role="group" aria-label="Text size">
            <button onClick={() => setPrefs({ ...prefs, size: Math.max(15, prefs.size - 1) })} className="p-2 text-plum hover:text-magenta" aria-label="Smaller text"><Minus className="h-3.5 w-3.5" /></button>
            <span className="w-7 text-center text-xs font-semibold tabular-nums text-plum">{prefs.size}</span>
            <button onClick={() => setPrefs({ ...prefs, size: Math.min(26, prefs.size + 1) })} className="p-2 text-plum hover:text-magenta" aria-label="Larger text"><Plus className="h-3.5 w-3.5" /></button>
          </div>
          <button onClick={() => setPrefs({ ...prefs, night: !prefs.night })} className="rounded-full border border-gold/40 p-2 text-plum hover:text-magenta" aria-label={prefs.night ? "Paper page" : "Night page"} aria-pressed={prefs.night}>{prefs.night ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
        </div>
      </div>

      {tocOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Contents">
          <button className="absolute inset-0 bg-cosmic-deep/60" aria-label="Close contents" onClick={() => setTocOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto bg-cream p-5 shadow-2xl">
            <button onClick={() => setTocOpen(false)} className="mb-3 ml-auto flex rounded-lg p-2 text-plum hover:bg-plum/10" aria-label="Close"><X className="h-5 w-5" /></button>
            {toc}
          </div>
        </div>
      )}

      <div className={cn("transition-colors", prefs.night ? "bg-cosmic-deep" : "bg-[hsl(40_60%_96%)]")}>
        <Container className="grid gap-10 py-10 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="hidden lg:block"><div className="sticky top-[calc(var(--nav-h)+64px)] max-h-[calc(100vh-var(--nav-h)-90px)] overflow-y-auto rounded-xl border border-gold/30 bg-cream p-4">{toc}</div></aside>
          <article lang="en" className={cn("mx-auto w-full max-w-[68ch] font-serif leading-[1.75]", prefs.night ? "text-cream/90" : "text-[hsl(330_30%_14%)]")} style={{ fontSize: prefs.size }}>
            {err && <p className="text-magenta">This edition couldn't be loaded. Check your connection and try again.</p>}
            {!ed && !err && <p className="flex items-center gap-2 text-plum/70"><LibraryIcon className="h-5 w-5 animate-pulse" aria-hidden /> Opening the book…</p>}
            {ed && chapterIdx === 0 && (
              <header className="mb-10 border-b border-gold/40 pb-8 text-center">
                <p className="eyebrow text-saffron-deep">{ed.year}</p>
                <h1 className={cn("mt-2 font-display text-[2em] font-bold leading-tight", prefs.night ? "text-cream" : "text-plum")}>{ed.title}</h1>
                {ed.subtitle && <p className="mt-2 italic opacity-80">{ed.subtitle}</p>}
                <p className="mt-4">by {ed.author}{ed.illustrator ? <>, illustrated by {ed.illustrator}</> : null}</p>
              </header>
            )}
            {chapter && (
              <>
                <h2 className={cn("mb-8 text-center font-display text-[1.6em] font-semibold", prefs.night ? "text-gold-soft" : "text-plum")}>{chapter.title}</h2>
                {chapter.blocks.map((b, i) => {
                  if (b.t === "img") return (
                    <figure key={i} id={`b-${i}`} className="my-6 flex justify-center">
                      <img src={b.src} alt={b.x || "Illustration from the original edition"} loading="lazy" className="max-h-[420px] w-auto rounded-md shadow-lg ring-1 ring-gold/40" />
                    </figure>
                  );
                  if (b.t === "h") return <h3 key={i} id={`b-${i}`} className={cn("scroll-mt-[calc(var(--nav-h)+70px)] mt-10 mb-3 text-center font-display text-[1.15em] font-semibold tracking-wide", prefs.night ? "text-gold-soft" : "text-plum")}><Inline text={b.x.replace(/^§ ?(\d+)\.\s*/, "§ $1. ")} /></h3>;
                  if (b.t === "c") return <p key={i} className="my-3 text-center italic"><Inline text={b.x} /></p>;
                  if (isMinorHeading(b)) return <h4 key={i} id={`b-${i}`} className={cn("scroll-mt-[calc(var(--nav-h)+70px)] mt-8 mb-2 font-display text-[1.05em] font-semibold", prefs.night ? "text-gold-soft" : "text-saffron-deep")}><Inline text={b.x} /></h4>;
                  return <p key={i} className="mb-4 text-justify [hyphens:auto] indent-6 first:indent-0"><Inline text={b.x} /></p>;
                })}
                <nav aria-label="Chapter navigation" className="mt-14 flex items-center justify-between gap-3 border-t border-gold/40 pt-6 font-sans text-base">
                  {chapterIdx > 0 ? <button onClick={() => go(chapterIdx - 1)} className="btn-outline-plum"><ArrowLeft className="h-4 w-4" aria-hidden /> {ed!.chapters[chapterIdx - 1].title.split(" · ")[0]}</button> : <span />}
                  {chapterIdx < ed!.chapters.length - 1 ? <button onClick={() => go(chapterIdx + 1)} className="btn-saffron">{ed!.chapters[chapterIdx + 1].title.split(" · ")[0]} <ArrowRight className="h-4 w-4" aria-hidden /></button>
                    : <Link to="/library" className="btn-saffron">Back to the Library</Link>}
                </nav>
                <p className="mt-6 font-sans text-xs opacity-60">Public domain. Text from the <a className="underline" href={ed!.sourceUrl} target="_blank" rel="noopener noreferrer">{ed!.source}</a>; card images by Pamela Colman Smith (1909) via Wikimedia Commons.</p>
              </>
            )}
          </article>
        </Container>
      </div>
    </PageShell>
  );
}
