import { useCallback, useId, useRef, type ReactNode, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ViewDef { id: string; label: string; icon?: LucideIcon }

/** A page "view" kept in the URL (?view=...), so tabs survive reloads and links can point at one. */
export function useViewParam(ids: string[], fallback: string, key = "view") {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = raw && ids.includes(raw) ? raw : fallback;
  const setValue = useCallback((v: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (v === fallback) next.delete(key); else next.set(key, v);
      return next;
    }, { replace: true });
  }, [setParams, fallback, key]);
  return [value, setValue] as const;
}

interface Props {
  views: ViewDef[];
  value: string;
  onChange: (v: string) => void;
  label: string;
  /** Panel for the active view. */
  children: ReactNode;
  /** "page" = sticky full-width cream bar; "inline" = compact bar inside a section. */
  variant?: "page" | "inline";
  className?: string;
}

/** Tab-by-tab page navigation instead of one long scroll. */
export function ViewTabs({ views, value, onChange, label, children, variant = "page", className }: Props) {
  const base = useId();
  const barRef = useRef<HTMLDivElement>(null);

  const pick = (v: string, focus = false) => {
    onChange(v);
    if (focus) requestAnimationFrame(() => document.getElementById(`${base}-tab-${v}`)?.focus());
    // keep the reader at the top of the new view when the bar is stuck
    const bar = barRef.current;
    if (variant === "page" && bar) {
      const top = bar.getBoundingClientRect().top;
      if (top <= 64) window.scrollTo({ top: window.scrollY + top - (window.innerWidth >= 1024 ? 0 : 60), behavior: "smooth" });
    }
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = views.findIndex((v) => v.id === value);
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % views.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + views.length) % views.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = views.length - 1;
    if (n >= 0) { e.preventDefault(); pick(views[n].id, true); }
  };

  const tabs = (
    <div role="tablist" aria-label={label} onKeyDown={onKey}
      className={cn("flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", variant === "inline" && "border-b border-gold/30")}>
      {views.map((v) => {
        const active = v.id === value;
        const I = v.icon;
        return (
          <button key={v.id} id={`${base}-tab-${v.id}`} role="tab" type="button" aria-selected={active} aria-controls={`${base}-panel`}
            tabIndex={active ? 0 : -1} onClick={() => pick(v.id)}
            className={cn(
              "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/60 focus-visible:ring-inset",
              variant === "page" ? "py-3.5" : "py-2.5",
              active ? "text-plum" : "text-plum/65 hover:text-plum",
            )}>
            {I && <I className={cn("h-4 w-4", active ? "text-saffron-deep" : "text-gold")} aria-hidden />}
            {v.label}
            <span aria-hidden className={cn("absolute inset-x-2 bottom-0 h-[3px] rounded-t-full transition-all", active ? "bg-[linear-gradient(90deg,hsl(var(--saffron)),hsl(var(--saffron-deep)))]" : "bg-transparent")} />
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={className}>
      {variant === "page" ? (
        <div ref={barRef} className="sticky top-[var(--nav-h)] z-30 border-b border-gold/30 bg-cream/95 shadow-[0_6px_14px_-12px_hsl(var(--plum)/0.35)] backdrop-blur">
          <div className="mx-auto max-w-[1320px] px-2 sm:px-4">{tabs}</div>
        </div>
      ) : tabs}
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${value}`} tabIndex={-1} className="focus:outline-none">
        {children}
      </div>
    </div>
  );
}
