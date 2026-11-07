import { useState } from "react";
import { Play, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProtectedVideo } from "@/components/ProtectedVideo";

/** The eight films made by scripts/promo/make_home_films.py. Ids are the file names in /films. */
const FILMS = [
  { id: "home-film-v3-01-about", color: "#FF9A3C", tag: "About us", title: "Welcome to Astro Prophecies", line: "Our mission, and everything we have built for you.", length: "0:43" },
  { id: "home-film-v3-02-software", color: "#4FD1A0", tag: "Software", title: "The astrology workshop on your screen", line: "Jyotish Studio and ten more studios, explained.", length: "0:54" },
  { id: "home-film-v3-03-panchang", color: "#F2D58A", tag: "Panchang", title: "The Panchang in depth", line: "Five limbs, daily timings, Choghadiya and Hora.", length: "0:55" },
  { id: "home-film-v3-04-famous", color: "#F58BB3", tag: "Famous Charts", title: "Charts for study and research", line: "Twenty-five historical charts, with sources and ratings.", length: "1:00" },
  { id: "home-film-v3-05-consult", color: "#FFD34D", tag: "Consult", title: "Ask AI or Ask Human Astrologer", line: "Two ways to talk about what is on your mind.", length: "0:55" },
  { id: "home-film-v3-06-university", color: "#A78BFA", tag: "University", title: "Learn astrology with us", line: "Subjects, durations, real charts and your certificate.", length: "0:56" },
  { id: "home-film-v3-07-nations", color: "#6FD6A5", tag: "Countries & States", title: "Horoscopes of countries and states", line: "Twenty-one countries and 26 Indian states, with sources.", length: "1:16" },
  { id: "home-film-v3-08-finder", color: "#FFB27A", tag: "Combination Finder", title: "Combination Finder: when will it happen?", line: "The exact date and time a planetary combination occurs.", length: "1:12" },
] as const;

type Film = (typeof FILMS)[number];
const file = (id: string, tail: string) => `/films/${id}${tail}`;

function Card({ f, hidden, onOpen }: { f: Film; hidden?: boolean; onOpen: (f: Film) => void }) {
  return (
    <li className="shrink-0" aria-hidden={hidden || undefined}>
      <button
        type="button"
        tabIndex={hidden ? -1 : undefined}
        onClick={() => onOpen(f)}
        className="group block w-[210px] text-left focus-visible:outline-none sm:w-[240px]"
      >
        <span className="relative block aspect-[3/2] overflow-hidden rounded-2xl bg-[#2A0C14] ring-1 ring-white/10 transition-all duration-500 group-hover:-translate-y-1 group-hover:ring-2 group-focus-visible:ring-2" style={{ ["--c" as string]: f.color, boxShadow: `0 18px 40px -26px ${f.color}` }}>
          <img src={file(f.id, "-card.webp")} alt="" width={720} height={480} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white ring-1 ring-white/10 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: f.color, boxShadow: `0 0 8px ${f.color}` }} aria-hidden /> {f.tag}
          </span>
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow-lg transition-transform duration-300 group-hover:scale-110" style={{ color: "#3A0E18" }}><Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden /></span>
          </span>
          <span className="absolute bottom-2.5 right-3 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">{f.length}</span>
        </span>
        <b className="mt-3 block font-display text-[1.05rem] font-semibold leading-tight text-[#FFF3DC]">{f.title}</b>
        <span className="mt-0.5 block text-[0.78rem] leading-snug text-[#FFF3DC]/65">{f.line}</span>
      </button>
    </li>
  );
}

export function HomeFilms() {
  const [open, setOpen] = useState<Film | null>(null);
  return (
    <section aria-labelledby="films-h" className="relative overflow-hidden bg-[#14070B] py-9 sm:py-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(201,162,75,0.16),transparent)]" />
      <div className="relative mx-auto mb-6 max-w-[1320px] px-5 sm:px-8">
        <p className="eyebrow text-gold-soft">A glimpse inside</p>
        <h2 id="films-h" className="mt-2 max-w-3xl font-display text-3xl font-semibold leading-[1.05] text-[#FFF3DC] sm:text-4xl">
          A glimpse of <span className="italic text-gold-soft">what awaits you</span>
        </h2>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[#FFF3DC]/75">Step inside Astro Prophecies: the tools, the daily Panchang, famous charts, your astrologer and the University. Watch a minute and see what you will get.</p>
      </div>
      <nav aria-label="Films" className="films-crawl relative">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#14070B] to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#14070B] to-transparent" />
        <div className="films-track flex w-max gap-4 pl-4">
          <ul className="flex gap-4">{FILMS.map((f) => <Card key={f.id} f={f} onOpen={setOpen} />)}</ul>
          <ul className="flex gap-4" aria-hidden>{FILMS.map((f) => <Card key={f.id} f={f} hidden onOpen={setOpen} />)}</ul>
        </div>
      </nav>
      <p className="relative mx-auto mt-5 max-w-[1320px] px-5 text-xs text-[#FFF3DC]/55 sm:px-8">The presenter in these films is AI-generated. Astrology is guidance, not a guarantee.</p>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-4xl gap-0 overflow-hidden border-gold/40 bg-[#14070B] p-0 [&>button]:hidden">
          {open && (
            <>
              <DialogTitle className="sr-only">{open.title}</DialogTitle>
              <DialogDescription className="sr-only">{open.line}</DialogDescription>
              <ProtectedVideo key={open.id} autoPlay preload="metadata" poster={file(open.id, ".webp")} className="aspect-video w-full bg-black">
                <source src={file(open.id, ".mp4")} type="video/mp4" />
              </ProtectedVideo>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <b className="block font-display text-xl font-semibold text-[#FFF3DC]">{open.title}</b>
                  <span className="text-sm text-[#FFF3DC]/65">{open.line}</span>
                </div>
                <button type="button" onClick={() => setOpen(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-[#FFF3DC] hover:bg-white/20" aria-label="Close film"><X className="h-5 w-5" aria-hidden /></button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
