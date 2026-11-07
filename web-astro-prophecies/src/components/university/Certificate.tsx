import { forwardRef, useRef, type ReactNode } from "react";
import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import { batchEnd, certNo, durationLabel, nextBatch, totalHours, type Course } from "@/data/university";
import { Crest, Seal } from "./Crest";

const long = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

function Corner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={cn("absolute h-[7cqw] w-[7cqw] text-[#C9A24B]", className)} aria-hidden>
      <path d="M2 58 V18 C2 9 9 2 18 2 H58" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M9 58 V22 C9 15 15 9 22 9 H58" fill="none" stroke="#7C3AED" strokeOpacity=".5" strokeWidth="1" />
      <path d="M14 14 l6 0 l-3 -6 z M14 14 l0 6 l-6 -3 z" fill="currentColor" />
      <circle cx="14" cy="14" r="2.2" fill="#7C3AED" />
    </svg>
  );
}

function Signature({ role, d }: { role: string; d: string }) {
  return (
    <div className="flex w-[22cqw] flex-col items-center">
      <svg viewBox="0 0 200 50" className="h-[4.2cqw] w-[18cqw] text-[#2A1259]" aria-hidden>
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="mt-[0.3cqw] h-px w-full bg-[#2A1259]/40" />
      <span className="uap-serif mt-[0.6cqw] text-[1.05cqw] font-semibold text-[#2A1259]">{role}</span>
      <span className="text-[0.85cqw] text-[#1C1230]/60">University of Astro Prophecies</span>
    </div>
  );
}

/** A sample certificate or diploma for one course. Sized in container units, so it scales to any width. */
export const Certificate = forwardRef<HTMLDivElement, { course: Course; name?: string; className?: string; sample?: boolean }>(
  function Certificate({ course: c, name, className, sample = true }, ref) {
    const start = nextBatch();
    const end = batchEnd(start, c.weeks);
    const issued = new Date(end); issued.setDate(issued.getDate() + 21);
    const diploma = c.kind !== "certificate";
    const pg = c.kind === "pg-diploma";
    return (
      <div ref={ref} className={cn("uap-cert-wrap w-full", className)}>
        <div className="relative aspect-[297/210] w-full overflow-hidden bg-[#FFFEFB] text-[#1C1230] shadow-[0_30px_60px_-30px_rgba(42,18,89,0.55)]"
          style={{ backgroundImage: "radial-gradient(60% 55% at 50% 45%, rgba(196,181,253,0.16), transparent 70%), repeating-radial-gradient(circle at 50% 50%, rgba(124,58,237,0.035) 0 1px, transparent 1px 7px)" }}>
          {/* borders */}
          <div className="absolute inset-[1.6cqw] border-[0.35cqw] border-[#4C1D95]" />
          <div className="absolute inset-[2.3cqw] border-[0.12cqw] border-[#C9A24B]" />
          <Corner className="left-[2.6cqw] top-[2.6cqw]" />
          <Corner className="right-[2.6cqw] top-[2.6cqw] -scale-x-100" />
          <Corner className="bottom-[2.6cqw] left-[2.6cqw] -scale-y-100" />
          <Corner className="bottom-[2.6cqw] right-[2.6cqw] -scale-100" />
          {/* faint crest watermark */}
          <Crest className="pointer-events-none absolute left-1/2 top-[52%] h-[34cqw] -translate-x-1/2 -translate-y-1/2 opacity-[0.05]" />
          {sample && (
            <span className="uap-serif pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[18deg] select-none text-[13cqw] font-bold tracking-[0.2em] text-[#7C3AED]/[0.07]">SAMPLE</span>
          )}

          <div className="relative flex h-full flex-col items-center px-[7cqw] pb-[4cqw] pt-[4.2cqw] text-center">
            <Crest className="h-[7.2cqw]" />
            <p className="uap-serif mt-[0.8cqw] text-[2.7cqw] font-bold leading-none tracking-[0.1em] text-[#2A1259]">UNIVERSITY OF ASTRO PROPHECIES</p>
            <p className="mt-[0.6cqw] text-[1.05cqw] font-semibold uppercase tracking-[0.3em] text-[#7C3AED]">Student's Corner · Astro Prophecies</p>
            <p className="mt-[1.6cqw] font-display text-[2.7cqw] font-semibold italic leading-none text-[#8E6B22]">
              {pg ? "Postgraduate Diploma of Completion" : diploma ? "Diploma of Completion" : "Certificate of Completion"}
            </p>
            <p className="mt-[1.3cqw] text-[1.35cqw] text-[#1C1230]/70">This is to certify that</p>
            <p className="uap-script mt-[0.4cqw] min-w-[40cqw] border-b border-[#C9A24B]/70 px-[2cqw] pb-[0.2cqw] text-[5cqw] leading-[1.15] text-[#2A1259]">
              {name?.trim() || "Your Name Here"}
            </p>
            <p className="mt-[1.2cqw] text-[1.35cqw] text-[#1C1230]/75">has successfully completed the {pg ? "postgraduate-level diploma" : diploma ? "diploma" : "certificate"} programme</p>
            <p className="mt-[0.5cqw] max-w-[70cqw] font-display text-[2.35cqw] font-semibold leading-[1.15] text-[#5B21B6]">{c.name}</p>
            <p className="mt-[0.8cqw] max-w-[66cqw] text-[1.15cqw] leading-snug text-[#1C1230]/70">
              comprising {totalHours(c)} hours of live weekend instruction over {durationLabel(c.weeks)}, with assessment,
              from {long(start)} to {long(end)}
              {diploma ? "," : "."}
            </p>
            {c.designation && (
              <>
                <p className="mt-[0.5cqw] text-[1.15cqw] text-[#1C1230]/70">and is awarded the designation</p>
                <p className="uap-serif mt-[0.3cqw] text-[1.75cqw] font-bold tracking-[0.06em] text-[#2A1259]">{c.designation}</p>
              </>
            )}

            <div className="mt-auto flex w-full items-end justify-between">
              <Signature role="Dean of Studies" d="M8 34 C20 10 30 12 32 30 C34 44 44 20 56 22 C66 24 60 38 74 34 C90 30 96 12 110 16 C120 20 112 36 126 34 C142 32 150 22 168 24 C178 26 186 30 194 28" />
              <div className="flex flex-col items-center">
                <Seal className="h-[11cqw] w-[11cqw] drop-shadow-[0_0.4cqw_0.6cqw_rgba(76,29,149,0.35)]" />
                <p className="mt-[0.6cqw] text-[0.9cqw] text-[#1C1230]/65">
                  Certificate No. <b className="font-semibold text-[#2A1259]">{certNo(c, end.getFullYear())}</b> · Issued {long(issued)}
                </p>
              </div>
              <Signature role="Registrar" d="M10 30 C18 14 26 14 30 26 C34 38 40 36 46 22 C52 10 60 14 62 28 C64 40 76 34 84 24 C92 14 100 18 104 30 C108 42 124 30 134 22 C146 14 156 26 170 26 C180 26 188 22 194 18" />
            </div>
            <p className="mt-[1.2cqw] text-[0.78cqw] leading-snug text-[#1C1230]/50">
              Issued by Astro Prophecies in recognition of completed study. Not a degree or licence, and not recognised by the UGC or any government body.
            </p>
          </div>
        </div>
      </div>
    );
  },
);

/** Prints just this certificate, on its own A4 landscape page. */
export function printElement(el: HTMLElement | null) {
  if (!el) return;
  el.classList.add("uap-printing");
  document.body.classList.add("uap-print-mode");
  const done = () => {
    el.classList.remove("uap-printing");
    document.body.classList.remove("uap-print-mode");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1500);
}

/** Certificate with a print button underneath. */
export function PrintableCertificate({ course, name, className, children }: { course: Course; name?: string; className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className={className}>
      <Certificate ref={ref} course={course} name={name} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => printElement(ref.current)} className="uap-btn-ghost text-sm">
          <Printer className="h-4 w-4" aria-hidden /> Print sample certificate
        </button>
        {children}
      </div>
    </div>
  );
}
