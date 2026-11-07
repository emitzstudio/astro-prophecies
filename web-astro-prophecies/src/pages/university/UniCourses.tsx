import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { UniShell, Wrap, CourseCard, BASE, useUniTitle } from "@/components/university/UniShell";
import { COURSES, LEVEL_ORDER, TRACKS, fee, type CourseKind } from "@/data/university";

const SORTS = { path: "Learning path", short: "Shortest first", long: "Longest first", fee: "Fee: low to high" } as const;
type Sort = keyof typeof SORTS;

export default function UniCourses() {
  const [sp, setSp] = useSearchParams();
  const type = (sp.get("type") as CourseKind | null) ?? null;
  const track = sp.get("track");
  const level = sp.get("level");
  const sort = (sp.get("sort") as Sort) || "path";
  useUniTitle(type === "pg-diploma" ? "PG Diplomas" : type === "diploma" ? "Diploma courses" : type === "certificate" ? "Certificate courses" : "All courses");

  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    setSp(n, { replace: true });
  };

  const list = useMemo(() => {
    const l = COURSES.filter((c) => (!type || c.kind === type) && (!track || c.track === track) && (!level || c.level === level));
    const by: Record<Sort, (a: typeof l[0], b: typeof l[0]) => number> = {
      path: (a, b) => (a.kind === b.kind ? 0 : a.kind === "certificate" ? -1 : 1) || LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.weeks - b.weeks,
      short: (a, b) => a.weeks - b.weeks,
      long: (a, b) => b.weeks - a.weeks,
      fee: (a, b) => fee(a) - fee(b) || a.weeks - b.weeks,
    };
    return [...l].sort(by[sort]);
  }, [type, track, level, sort]);

  const levels = LEVEL_ORDER.filter((lv) => COURSES.some((c) => c.level === lv && (!type || c.kind === type)));
  const tracks = TRACKS.filter((t) => COURSES.some((c) => c.track === t && (!type || c.kind === type)));

  return (
    <UniShell>
      <section className="uap-mist border-b border-[#7C3AED]/10">
        <Wrap className="py-10">
          <nav className="text-sm text-[#1C1230]/55" aria-label="Breadcrumb"><Link to={BASE} className="hover:text-[#7C3AED]">University</Link> / Courses</nav>
          <h1 className="mt-2 font-display text-5xl font-semibold text-[#1C1230]">
            {type === "pg-diploma" ? "PG Diplomas" : type === "diploma" ? "Diploma courses" : type === "certificate" ? "Certificate courses" : "Course catalogue"}
          </h1>
          <p className="mt-2 max-w-2xl text-[#1C1230]/65">
            {type === "pg-diploma" ? "Year-long postgraduate-level diplomas for graduates and practitioners — awarded by Astro Prophecies, not a university PG Diploma." : type === "diploma" ? "Professional paths of 6 to 9 months, each with a capstone and a designation." : type === "certificate" ? "Focused courses of 8 to 12 weeks across 16 subjects. Every one costs ₹2,888 and ends with a certificate." : "Every course runs on weekends only and lasts a year or less."}
          </p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Programme type">
            {([[null, "All"], ["certificate", "Certificates"], ["diploma", "Diplomas"], ["pg-diploma", "PG Diplomas"]] as [CourseKind | null, string][]).map(([v, l]) => (
              <button key={l} type="button" className="uap-chip" data-on={type === v} onClick={() => { const n = new URLSearchParams(sp); if (v) n.set("type", v); else n.delete("type"); n.delete("level"); n.delete("track"); setSp(n, { replace: true }); }}>{l}</button>
            ))}
          </div>
        </Wrap>
      </section>

      <section>
        <Wrap className="py-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Level">
              <span className="mr-1 text-xs font-bold uppercase tracking-[0.14em] text-[#1C1230]/50">Level</span>
              <button type="button" className="uap-chip" data-on={!level} onClick={() => set("level", null)}>Any</button>
              {levels.map((lv) => <button key={lv} type="button" className="uap-chip" data-on={level === lv} onClick={() => set("level", level === lv ? null : lv)}>{lv}</button>)}
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-[#2A1259]">Sort
              <select className="uap-field !w-auto !py-2" value={sort} onChange={(e) => set("sort", e.target.value === "path" ? null : e.target.value)}>
                {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Subject">
            <span className="mr-1 text-xs font-bold uppercase tracking-[0.14em] text-[#1C1230]/50">Subject</span>
            <button type="button" className="uap-chip" data-on={!track} onClick={() => set("track", null)}>Any</button>
            {tracks.map((t) => <button key={t} type="button" className="uap-chip" data-on={track === t} onClick={() => set("track", track === t ? null : t)}>{t}</button>)}
          </div>

          <p className="mt-6 text-sm text-[#1C1230]/60" aria-live="polite">{list.length} {list.length === 1 ? "course" : "courses"}</p>
          {list.length ? (
            <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c, i) => <CourseCard key={c.slug} c={c} className="uap-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} />)}
            </div>
          ) : (
            <div className="uap-card mt-3 flex flex-col items-center p-10 text-center">
              <SearchX className="h-9 w-9 text-[#8B5CF6]" aria-hidden />
              <p className="mt-3 font-display text-2xl font-semibold">No course matches these filters</p>
              <button type="button" className="uap-btn-ghost mt-4 text-sm" onClick={() => setSp(new URLSearchParams(), { replace: true })}>Clear filters</button>
            </div>
          )}
        </Wrap>
      </section>
    </UniShell>
  );
}
