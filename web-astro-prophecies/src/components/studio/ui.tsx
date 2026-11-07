import { useContext, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ChartEnv } from "@/components/charts/ChartView";
import { cn } from "@/lib/utils";
import { BoardClose, placeItem, useBoardItem } from "./board";

/** Stable window key from a title: counts and dates change with the data, so "Cards · 12" and "Cards · 13" are one window. */
const windowKey = (t: string) => t.replace(/\d+([.,:]\d+)*/g, "#").split(/ · | \(| — |: /)[0].trim() || t;

/** A sub-window inside the software: thin header strip with a title, then content. */
export function Pane({ title, right, children, className, bodyClass, id, brand, label, wid, boardSize, noClose }: {
  title: ReactNode; right?: ReactNode; children: ReactNode; className?: string; bodyClass?: string; id?: string;
  /** Chart panes: header on the program's title colour (e.g. bottle green with gold text). */ brand?: boolean; label?: string;
  /** Stable window key for the free layout (needed when the title changes with the data). */ wid?: string;
  /** Default size (grid columns / 8px rows) when this window is added back to a customised screen. */ boardSize?: { w: number; h: number };
  /** Window has its own close control. */ noClose?: boolean;
}) {
  const name = label ?? (typeof title === "string" ? title : undefined);
  const b = useBoardItem(wid ?? id ?? (name && windowKey(name)), name ?? "Window", boardSize);
  const parentEnv = useContext(ChartEnv);
  const look = b.look;
  // Window colours (right-click the title): the body, its tables and its charts follow them.
  const env = useMemo(() => (look ? { ...parentEnv, ink: look.ink ?? parentEnv.ink, paper: look.bg ?? parentEnv.paper } : parentEnv), [look, parentEnv]);
  const lookStyle: CSSProperties | undefined = look ? {
    ...(look.bg ? { "--st-pane": look.bg, "--st-head": `color-mix(in srgb, ${look.bg} 86%, ${look.ink ?? "currentColor"})`, "--st-line": `color-mix(in srgb, ${look.bg} 72%, ${look.ink ?? "currentColor"})` } : {}),
    ...(look.ink ? { "--st-ink": look.ink, color: look.ink } : {}),
  } as CSSProperties : undefined;
  const section = (
    <section id={id} aria-label={name} ref={b.ref} data-board-item={b.on ? "" : undefined} data-wkey={b.wkey ?? undefined} style={lookStyle}
      className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-[6px] border border-[var(--st-line)] bg-[var(--st-pane)] shadow-[0_1px_0_rgba(90,20,32,0.04),0_6px_18px_-12px_rgba(90,20,32,0.35)] break-inside-avoid", className, b.custom && "!h-full !max-h-none")}>
      <header onPointerDown={b.on ? b.onGrab : undefined} title={b.on ? "Drag to move this window" : undefined}
        className={cn("st-whead flex shrink-0 items-center gap-2 border-b px-2.5", "h-7", brand && "st-brand", b.on && "cursor-grab select-none active:cursor-grabbing", brand ? "border-[var(--st-title)] bg-[var(--st-title)] text-[var(--st-title-ink)] print:bg-white print:text-black" : "border-[var(--st-line)] bg-[var(--st-head)] text-[var(--st-ink)]")}>
        <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rotate-45", brand ? "bg-[var(--st-title-ink)]" : "bg-[var(--st-accent)]")} />
        <h2 className={cn("min-w-0 flex-1 truncate font-bold", brand ? "text-[12px] leading-7 tracking-[0.01em]" : "text-[11.5px] uppercase tracking-[0.08em]")} title={label}>{title}</h2>
        {right && <div className="flex shrink-0 items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>{right}</div>}
        {b.on && !noClose && <BoardClose onClose={b.close} title={name ?? "window"} />}
      </header>
      <div data-chart={brand ? "" : undefined} className={cn("min-h-0 flex-1", bodyClass, b.custom && "overflow-auto")}>
        <ChartEnv.Provider value={env}>{children}</ChartEnv.Provider>
      </div>
      {/* Before the tab is customised the corner still resizes (the first drag switches to the free layout). */}
      {b.on && !b.custom && (
        <span role="presentation" title="Drag to resize" onPointerDown={b.onResize}
          className="absolute bottom-[1px] right-[1px] z-10 h-3 w-3 cursor-nwse-resize rounded-br-[5px] border-b-2 border-r-2 border-[var(--st-ink)]/25 hover:border-[var(--st-accent)] print:hidden" />
      )}
    </section>
  );
  return placeItem(b, section);
}

/** Desktop-style tabs along the bottom of a pane (like Key Info / Houses / KP). */
export function BottomTabs({ tabs, initial, label }: { tabs: { id: string; label: string; content: ReactNode }[]; initial?: string; label: string }) {
  const [cur, setCur] = useState(initial ?? tabs[0].id);
  const active = tabs.find((t) => t.id === cur) ?? tabs[0];
  return (
    <div className="flex h-full flex-col">
      <div role="tabpanel" id={`bt-${label}-${active.id}`} aria-labelledby={`bt-${label}-t-${active.id}`} className="min-h-0 flex-1 overflow-auto [scrollbar-width:thin]">{active.content}</div>
      <div role="tablist" aria-label={label} className="flex shrink-0 flex-wrap gap-px border-t border-[var(--st-line)] bg-[var(--st-head)] px-1.5 pb-1">
        {tabs.map((t) => (
          <button key={t.id} role="tab" id={`bt-${label}-t-${t.id}`} aria-selected={t.id === active.id} aria-controls={`bt-${label}-${t.id}`} onClick={() => setCur(t.id)}
            className={cn("-mt-px rounded-b-[5px] border border-t-0 px-3 py-1 text-[12px] font-semibold transition-colors",
              t.id === active.id ? "border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)]" : "border-transparent text-[var(--st-ink)]/65 hover:bg-[var(--st-pane)]/60 hover:text-[var(--st-ink)]")}>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Dense software table. */
export function DataTable({ head, rows, caption, className, highlight }: { head: ReactNode[]; rows: ReactNode[][]; caption: string; className?: string; highlight?: (i: number) => boolean }) {
  return (
    <table className={cn("w-full border-collapse text-[12.5px] text-[var(--st-ink)]", className)}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>{head.map((h, i) => <th key={i} scope="col" className="sticky top-0 z-[1] whitespace-nowrap border-b border-[var(--st-line)] bg-[var(--st-pane)] px-2 py-1.5 text-left text-[11px] font-bold uppercase tracking-wide text-[var(--st-ink)]/60">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={cn("border-b border-[var(--st-line)]/45 last:border-0", highlight?.(i) ? "bg-[var(--st-accent)]/10 font-semibold" : i % 2 ? "bg-[var(--st-head)]/35" : "")}>
            {r.map((c, j) => <td key={j} className="whitespace-nowrap px-2 py-[5px] tabular-nums">{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Status shown only for items that are not ready yet; ready items carry no badge. */
export function StatusBadge({ ready, children }: { ready?: boolean; children?: ReactNode }) {
  if (ready) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
      ready ? "bg-teal/15 text-teal" : "bg-[var(--st-accent)]/12 text-[var(--st-accent)]")}>
      {children ?? (ready ? "Ready" : "Being built")}
    </span>
  );
}
