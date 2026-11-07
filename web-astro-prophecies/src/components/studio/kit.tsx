// Shared building blocks and colour themes for the module programs.
import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { placeTile, useBoardItem } from "./board";

const v = (title: string, titleInk: string, menu: string, canvas: string, pane: string, head: string, line: string, ink: string, accent: string, tab: string) => ({
  "--st-title": title, "--st-title-ink": titleInk, "--st-menu": menu, "--st-canvas": canvas, "--st-pane": pane,
  "--st-head": head, "--st-line": line, "--st-ink": ink, "--st-accent": accent, "--st-tab": tab,
});

/** Each program has its own palette so it reads as a separate application. No blue or indigo. */
export const APP_THEMES = {
  numerology: v("#06372B", "#BFF0C9", "#F1FAF3", "#D6EBDD", "#FBFFFC", "#DFF0E3", "#9CCBAA", "#0E3A2C", "#0E9467", "#C6E0CE"),
  vastu: v("#5A2414", "#F6DCC0", "#FBF3EA", "#EEDCC9", "#FFFAF4", "#F4E2CF", "#D2A982", "#4A1F10", "#C2541F", "#E6CDB3"),
  tarot: { ...v("#000000", "#E6C36A", "#0A090C", "#050506", "#111014", "#231A2B", "#4A3958", "#F1E8D8", "#D9AE4F", "#121015"), "--st-mauve": "#B08FC0" },
  western: v("#0C3B3A", "#D9F2EA", "#F2FAF8", "#D6E9E5", "#FCFFFE", "#E0F0EC", "#9CC7BF", "#0F3433", "#E0663A", "#C8E0DB"),
  chinese: v("#120C0A", "#E3B94F", "#FBF4E6", "#EFE3CC", "#FFFBF2", "#F3E3C4", "#C9A66B", "#2A1410", "#B3171D", "#E5D3B0"),
  hellenistic: v("#3A3A1E", "#EADFC0", "#F7F5EF", "#E6E2D6", "#FDFCF8", "#EEEADD", "#C3B897", "#2F2D1C", "#9A6B2A", "#DCD6C4"),
  matching: v("#8A1538", "#FFE3B3", "#FFF5F3", "#F8E1DD", "#FFFCFB", "#FBE6E1", "#E2AFA6", "#4A1020", "#D2386C", "#F1D3CD"),
  prashna: v("#FFD86B", "#2B2620", "#FDF9EE", "#F7F0DE", "#FFFEF9", "#F9E9B8", "#E3D2A4", "#33291B", "#B07C00", "#F2E5C4"),
  kp: v("#1F2421", "#D6F07A", "#F5F7F2", "#E5EAE0", "#FFFFFF", "#EBF0E4", "#B5C2A8", "#1F2421", "#5C8A1E", "#DCE4D3"),
  fengshui: v("#173A2E", "#F2C9A0", "#F6F3EA", "#E3E7DA", "#FFFEF8", "#E9EDDF", "#B4C1A6", "#16301F", "#B3261E", "#D9E0CC"),
  nadi: v("#4B3A1A", "#F3E3B0", "#F8F1DE", "#EDE1C1", "#FFFBEF", "#F1E5C5", "#CDB67E", "#3A2C12", "#A0711C", "#E5D6AE"),
} as const;

/** Text input styled for the program's theme. */
export const FIELD = "w-full rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1.5 text-[13px] text-[var(--st-ink)] placeholder:text-[var(--st-ink)]/40 focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/40";
export const BTN = "inline-flex items-center justify-center gap-1.5 rounded bg-[var(--st-accent)] px-3 py-1.5 text-[12.5px] font-bold text-white shadow-sm transition hover:brightness-110 active:translate-y-px disabled:opacity-40";
export const BTN_GHOST = "inline-flex items-center justify-center gap-1.5 rounded border border-[var(--st-line)] bg-[var(--st-pane)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--st-ink)] transition hover:border-[var(--st-accent)] active:translate-y-px disabled:opacity-40";

export function Field({ label, children, className, hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cn("block text-[12px] font-semibold text-[var(--st-ink)]/80", className)}>
      <span className="mb-1 block">{label}</span>
      {children}
      {hint && <span className="mt-0.5 block text-[11px] font-normal opacity-70">{hint}</span>}
    </label>
  );
}

/** Big number tile. */
export function NumTile({ label, value, sub, onClick, active, tone }: { label: string; value: ReactNode; sub?: ReactNode; onClick?: () => void; active?: boolean; tone?: "good" | "bad" | "mixed" }) {
  const Cmp = onClick ? "button" : "div";
  const b = useBoardItem(`tile:${label}`, label, { w: 8, h: 12 });
  return placeTile(b, (
    <Cmp ref={b.ref} data-board-item={b.on ? "" : undefined} onClick={onClick} className={cn("flex min-w-0 flex-col items-start rounded border bg-[var(--st-pane)] p-2.5 text-left transition-colors",
      active ? "border-[var(--st-accent)] ring-2 ring-[var(--st-accent)]/25" : "border-[var(--st-line)]", onClick && "hover:border-[var(--st-accent)]")}>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-ink)]/60">{label}</span>
      <span className={cn("mt-0.5 font-display text-[30px] font-semibold leading-none tabular-nums",
        tone === "good" ? "text-[#1E8A4C]" : tone === "bad" ? "text-[#B3261E]" : "text-[var(--st-accent)]")}>{value}</span>
      {sub && <span className="mt-1 text-[11.5px] leading-snug text-[var(--st-ink)]/75">{sub}</span>}
    </Cmp>
  ), label);
}

export function Tone({ tone, children }: { tone: "good" | "bad" | "mixed" | "neutral"; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider",
      tone === "good" ? "bg-[#1E8A4C]/15 text-[#1E8A4C]" : tone === "bad" ? "bg-[#B3261E]/12 text-[#B3261E]" : tone === "mixed" ? "bg-[#C98A12]/15 text-[#A36E06]" : "bg-[var(--st-ink)]/10 text-[var(--st-ink)]/75")}>
      {children}
    </span>
  );
}

/** Honest method note for simplified or tradition-dependent calculations. */
export function MethodNote({ children, className }: { children: ReactNode; className?: string }) {
  const b = useBoardItem("note", "Method note", { w: 24, h: 8 });
  return placeTile(b, (
    <p ref={b.ref} data-board-item={b.on ? "" : undefined} className={cn("flex gap-1.5 rounded border border-dashed border-[var(--st-line)] bg-[var(--st-head)]/40 px-2.5 py-1.5 text-[11.5px] leading-snug text-[var(--st-ink)]/75", className)}>
      <Info className="mt-px h-3.5 w-3.5 shrink-0 text-[var(--st-accent)]" aria-hidden /> <span>{children}</span>
    </p>
  ), "Method note");
}

export function Meter({ label, value, max, right }: { label: ReactNode; value: number; max: number; right?: ReactNode }) {
  return (
    <div>
      <div className="flex justify-between text-[12px] text-[var(--st-ink)]"><span className="font-semibold">{label}</span><span className="tabular-nums opacity-75">{right ?? value}</span></div>
      <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-[var(--st-ink)]/10"><div className="h-full rounded-full bg-[var(--st-accent)] transition-[width] duration-500" style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} /></div>
    </div>
  );
}

export const P = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("text-[12.5px] leading-relaxed text-[var(--st-ink)]/85", className)}>{children}</p>;
export const H3 = ({ children, className }: { children: ReactNode; className?: string }) => <h3 className={cn("text-[13px] font-bold text-[var(--st-ink)]", className)}>{children}</h3>;
