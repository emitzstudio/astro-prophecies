import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { ProtectedVideo } from "@/components/ProtectedVideo";
import { Wrap, SectionHead } from "@/components/university/UniShell";

/** The four promo films made by scripts/promo/make_promos.py. */
const VIDEOS = [
  { id: "uap-promo-01-tour-v1", title: "A tour of the University", line: "Subjects, levels, live weekend classes and your certificate.", length: "1:01" },
  { id: "uap-promo-02-why-v1", title: "Why learn astrology?", line: "Patience, helping the people you love, and learning it properly.", length: "0:48" },
  { id: "uap-promo-03-courses-v1", title: "The courses in under a minute", line: "Certificates, diplomas and PG diplomas, with their fixed fees.", length: "0:53" },
  { id: "uap-promo-04-weekend-v1", title: "Two hours a weekend", line: "Saturday and Sunday batches, one hour each day.", length: "0:34" },
] as const;

const src = (id: string, ext: "mp4" | "webp") => `/university/video/${id}.${ext}`;

export function PromoVideos() {
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLVideoElement>(null);
  const v = VIDEOS[active];

  const pick = (i: number) => {
    if (i === active) return;
    setActive(i);
    // the <video> element is re-keyed, so play it once React has swapped it in
    requestAnimationFrame(() => void ref.current?.play().catch(() => undefined));
  };

  return (
    <section className="uap-mist">
      <Wrap className="py-16">
        <SectionHead eyebrow="Watch" title={<>See the University <span className="italic text-[#7C3AED]">in a minute</span></>} sub="Four short films about the subjects, the courses and the weekend timetable." />
        <div className="mt-9 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          <figure className="overflow-hidden rounded-[1.25rem] bg-[#1C1230] ring-1 ring-[#7C3AED]/20 shadow-[0_30px_60px_-36px_rgba(76,29,149,0.7)]">
            <ProtectedVideo key={v.id} ref={ref} preload="none" poster={src(v.id, "webp")} className="aspect-video w-full bg-[#1C1230]">
              <source src={src(v.id, "mp4")} type="video/mp4" />
            </ProtectedVideo>
            <figcaption className="flex items-baseline justify-between gap-4 px-5 py-4 text-white">
              <span className="font-display text-xl font-semibold">{v.title}</span>
              <span className="shrink-0 text-xs text-[#E9D9A6]">{v.length}</span>
            </figcaption>
          </figure>
          <ul className="grid content-start gap-3">
            {VIDEOS.map((x, i) => (
              <li key={x.id}>
                <button type="button" onClick={() => pick(i)} aria-pressed={i === active} className={`uap-lift group flex w-full items-center gap-4 rounded-2xl border bg-white p-2.5 text-left ${i === active ? "border-[#7C3AED]/60 ring-2 ring-[#8B5CF6]/25" : "border-[#7C3AED]/14"}`}>
                  <span className="relative w-32 shrink-0 overflow-hidden rounded-xl">
                    <img src={src(x.id, "webp")} alt="" loading="lazy" className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute inset-0 grid place-items-center bg-[#2A1259]/25">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/85 text-[#7C3AED] backdrop-blur"><Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden /></span>
                    </span>
                    <span className="absolute bottom-1 right-1 rounded bg-[#1C1230]/75 px-1.5 text-[0.65rem] font-semibold text-white">{x.length}</span>
                  </span>
                  <span className="min-w-0">
                    <b className="block text-[0.95rem] leading-snug text-[#1C1230]">{x.title}</b>
                    <span className="mt-0.5 block text-[0.8rem] leading-snug text-[#1C1230]/60">{x.line}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-5 text-xs leading-relaxed text-[#1C1230]/55">The presenter in these films is AI-generated. Certificates and diplomas are not degrees and are not UGC or government recognised.</p>
      </Wrap>
    </section>
  );
}
