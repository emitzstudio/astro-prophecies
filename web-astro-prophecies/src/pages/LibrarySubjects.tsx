import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { ERA_RANK, SUBJECTS, subjectBySlug, subjectCount, subjectHref, type Era, type ShelfBook, type Subject } from "@/data/shelves";
import NotFound from "./NotFound";
import { cn } from "@/lib/utils";

const ERAS: Era[] = ["Classic", "Modern", "Latest"];
const ERA_STYLE: Record<Era, string> = {
  Classic: "bg-gold/25 text-plum",
  Modern: "bg-plum/10 text-plum",
  Latest: "bg-teal/15 text-teal",
};
const ERA_SPINE: Record<Era, string> = {
  Classic: "from-[#0A5A8A] to-[#012A44]",
  Modern: "from-[#0A5A8A] to-[#012A44]",
  Latest: "from-[#0A5A8A] to-[#012A44]",
};

type SortKey = "listed" | "era-old" | "era-new" | "title" | "author";
const SORTS: { id: SortKey; label: string }[] = [
  { id: "listed", label: "As listed (by system)" },
  { id: "era-old", label: "Era: Classic first" },
  { id: "era-new", label: "Era: Latest first" },
  { id: "title", label: "Title A to Z" },
  { id: "author", label: "Author A to Z" },
];

const authorKey = (a: string) => a.replace(/^(Dr\.|Sir|Swami|Pandit|Maharishi|Lord|King|Acharya|Taoist Master)\s+/i, "").toLowerCase();

type Row = ShelfBook & { system: string; sid: string; order: number };

function BookRow({ book, showSystem }: { book: Row; showSystem: boolean }) {
  return (
    <li className="card-cream flex h-full gap-4 p-4">
      <div aria-hidden className={cn("relative flex h-24 w-16 shrink-0 flex-col justify-between overflow-hidden rounded-r-md rounded-l-sm bg-gradient-to-br p-2 shadow-[4px_6px_14px_-6px_rgba(40,10,30,0.55)] ring-1 ring-gold/40", ERA_SPINE[book.era])}>
        <span className="absolute inset-y-0 left-1.5 w-px bg-gold/50" />
        <span className="line-clamp-4 pl-2 font-display text-[9px] font-semibold leading-tight text-gold-soft">{book.title}</span>
      </div>
      <div className="min-w-0 flex-1">
        <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold", ERA_STYLE[book.era])}>{book.era}</span>
        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-plum">
          {book.link ? <a href={book.link} target="_blank" rel="noopener noreferrer" className="hover:text-magenta">{book.title}</a> : book.title}
        </h3>
        <p className="text-sm text-plum/75">{book.author}</p>
        {book.note && <p className="text-xs text-plum/60">{book.note}</p>}
        {showSystem && <p className="mt-1 text-xs font-semibold text-saffron-deep">{book.system}</p>}
      </div>
    </li>
  );
}

function SubjectBar({ active }: { active?: string }) {
  return (
    <div className="sticky top-[var(--nav-h)] z-20 border-b border-gold/30 bg-cream/90 backdrop-blur">
      <nav aria-label="Library subjects" className="mx-auto flex max-w-[1320px] gap-1 overflow-x-auto px-4 py-2 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link to="/library" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold text-plum/75 transition-colors hover:bg-plum/10 hover:text-plum">All shelves</Link>
        {SUBJECTS.map((s) => (
          <Link key={s.slug} to={subjectHref(s)} aria-current={active === s.slug ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition-colors", active === s.slug ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10 hover:text-plum")}>
            {s.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("rounded-full border px-3 py-1 text-sm font-semibold transition-colors", on ? "border-plum bg-plum text-cream" : "border-gold/50 bg-white text-plum/80 hover:border-saffron hover:text-plum")}>
      {children}
    </button>
  );
}

function SubjectView({ subject }: { subject: Subject }) {
  const [q, setQ] = useState("");
  const [params] = useSearchParams();
  const fromUrl = params.get("system");
  const [sid, setSid] = useState(subject.systems.some((x) => x.id === fromUrl) ? (fromUrl as string) : "all");
  const [era, setEra] = useState<Era | "all">("all");
  const [sort, setSort] = useState<SortKey>("listed");

  const all = useMemo<Row[]>(() => {
    let n = 0;
    return subject.systems.flatMap((s) => s.books.map((bk) => ({ ...bk, system: s.name, sid: s.id, order: n++ })));
  }, [subject]);

  const rows = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = all.filter((r) => (sid === "all" || r.sid === sid) && (era === "all" || r.era === era)
      && words.every((w) => `${r.title} ${r.author} ${r.system} ${r.note ?? ""}`.toLowerCase().includes(w)));
    const by: Record<SortKey, (a: Row, c: Row) => number> = {
      listed: (a, c) => a.order - c.order,
      "era-old": (a, c) => ERA_RANK[a.era] - ERA_RANK[c.era],
      "era-new": (a, c) => ERA_RANK[c.era] - ERA_RANK[a.era],
      title: (a, c) => a.title.localeCompare(c.title),
      author: (a, c) => authorKey(a.author).localeCompare(authorKey(c.author)),
    };
    return [...list].sort((a, c) => by[sort](a, c) || a.order - c.order);
  }, [all, q, sid, era, sort]);

  const active = q || sid !== "all" || era !== "all";
  const reset = () => { setQ(""); setSid("all"); setEra("all"); };

  return (
    <Container className="space-y-8 py-8">
      <section aria-label="Filter and sort" className="card-cream space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="subject-q" className="sr-only">Search this subject</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input id="subject-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, author or system" autoComplete="off"
              className="h-10 w-full rounded-full border border-gold/50 bg-white pl-9 pr-3 text-sm text-plum outline-none placeholder:text-plum/45 focus:border-saffron focus:ring-2 focus:ring-saffron/30" />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="subject-sort" className="whitespace-nowrap text-sm font-semibold text-plum/75">Sort by</label>
            <select id="subject-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-10 rounded-full border border-gold/50 bg-white px-3 text-sm text-plum outline-none focus:border-saffron focus:ring-2 focus:ring-saffron/30">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>
        <div>
          <p className="eyebrow mb-1.5 text-saffron-deep">Era</p>
          <div className="flex flex-wrap gap-2">
            <Chip on={era === "all"} onClick={() => setEra("all")}>All</Chip>
            {ERAS.map((e) => <Chip key={e} on={era === e} onClick={() => setEra(e)}>{e}</Chip>)}
          </div>
        </div>
        <div>
          <p className="eyebrow mb-1.5 text-saffron-deep">System</p>
          <div className="flex flex-wrap gap-2">
            <Chip on={sid === "all"} onClick={() => setSid("all")}>All systems</Chip>
            {subject.systems.map((s) => <Chip key={s.id} on={sid === s.id} onClick={() => setSid(s.id)}>{s.name}</Chip>)}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-gold/30 pt-3 text-sm text-plum/75" aria-live="polite">
          <span>{rows.length} of {all.length} books</span>
          {active && <button type="button" onClick={reset} className="inline-flex items-center gap-1 font-semibold text-saffron-deep hover:underline"><X className="h-3.5 w-3.5" aria-hidden />Clear filters</button>}
        </div>
      </section>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-gold/30 bg-white/70 p-4 text-plum/75">No books match these filters. <button type="button" onClick={reset} className="font-semibold text-saffron-deep hover:underline">Clear filters</button></p>
      ) : sort === "listed" ? (
        subject.systems.map((s) => {
          const list = rows.filter((r) => r.sid === s.id);
          if (!list.length) return null;
          return (
            <section key={s.id} aria-labelledby={`sys-${s.id}`}>
              <div className="mb-4 flex items-end justify-between gap-3 border-b border-gold/30 pb-2">
                <h2 id={`sys-${s.id}`} className="font-display text-2xl font-semibold text-plum">{s.name}</h2>
                <span className="eyebrow text-saffron-deep">{list.length} book{list.length === 1 ? "" : "s"}</span>
              </div>
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((r) => <BookRow key={r.title} book={r} showSystem={false} />)}</ul>
            </section>
          );
        })
      ) : (
        <section aria-label="Sorted books">
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map((r) => <BookRow key={r.title} book={r} showSystem />)}</ul>
        </section>
      )}

      <p className="rounded-xl border border-gold/30 bg-white/70 p-4 text-sm text-plum/75">
        <strong className="text-plum">About this list.</strong> Books are listed by name for reference. Links to each book will be added soon. Era tags: Classic, Modern or Latest. No publication years are shown because none have been confirmed yet, so the era sort is the closest to a date order.
      </p>
    </Container>
  );
}

export function LibrarySubject() {
  const { slug = "" } = useParams();
  const subject = subjectBySlug(slug);
  if (!subject) return <NotFound />;
  return (
    <PageShell title={subject.name} realm="realm-library">
      <PageHeader title={subject.name} crumbs={[{ label: "Home", to: "/" }, { label: "Library", to: "/library" }]} subtitle={`(${subject.covers})`} />
      <SubjectBar active={subject.slug} />
      <SubjectView key={subject.slug} subject={subject} />
    </PageShell>
  );
}

/** Eight subject cards for the Library home. */
export function SubjectCards() {
  return (
    <section aria-labelledby="by-subject">
      <div className="mb-4 flex items-end justify-between gap-3 border-b border-gold/30 pb-2">
        <h2 id="by-subject" className="font-display text-2xl font-semibold text-plum sm:text-3xl">Browse by subject</h2>
        <span className="eyebrow text-saffron-deep">8 subjects</span>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SUBJECTS.map((s, i) => (
          <li key={s.slug}>
            <Link to={subjectHref(s)} className="card-cream group flex h-full flex-col p-4 transition-transform hover:-translate-y-0.5">
              <span className="font-display text-sm font-semibold text-saffron-deep">{i + 1}</span>
              <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-plum group-hover:text-magenta">{s.name}</h3>
              <p className="mt-1 flex-1 text-sm text-plum/70">{s.covers}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-saffron-deep">{subjectCount(s)} books <ArrowRight className="h-4 w-4" aria-hidden /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
