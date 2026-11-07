import { useEffect, useRef, useState } from "react";
import { ChakraIcon } from "@/components/studio/ChakraIcon";
import { Link } from "react-router-dom";
import { X, MessageCircle, ScrollText, Leaf, LifeBuoy, ArrowUpRight } from "lucide-react";
import { useT } from "@/lib/i18n";
import { openChatWindow } from "@/lib/chat";
import { cn } from "@/lib/utils";

/** Floating sparkle button (bottom-right) with quick help actions. */
export function HelpWidget() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    panelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-plum transition-colors hover:bg-gold/15 focus-visible:bg-gold/15";

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6 print:hidden">
      {open && (
        <div ref={panelRef} id="help-panel" role="dialog" aria-label={t("help.title")} className="rise-in w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gold/50 bg-cream shadow-2xl shadow-plum/25">
          <div className="relative overflow-hidden bg-cosmic px-4 py-4 text-cream">
            <div className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-gold/30 blur-2xl" aria-hidden />
            <p className="font-display text-2xl font-semibold leading-tight">{t("help.title")}</p>
            <p className="mt-0.5 text-xs text-cream/75">{t("help.note")}</p>
          </div>
          <div className="p-2">
            <button type="button" className={cn(item, "bg-saffron/10")} onClick={() => { openChatWindow(); setOpen(false); }}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-saffron text-white"><MessageCircle className="h-4 w-4" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block">{t("help.chat")}</span>
                <span className="block text-xs font-normal text-plum/70">{t("help.chatSub")}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 text-plum/50" aria-hidden />
            </button>
            <Link to="/software/astrology" className={item} onClick={() => setOpen(false)}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-plum/10 text-plum"><ScrollText className="h-4 w-4" aria-hidden /></span>
              {t("help.kundli")}
            </Link>
            <Link to="/remedies" className={item} onClick={() => setOpen(false)}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal/15 text-teal-deep"><Leaf className="h-4 w-4" aria-hidden /></span>
              {t("help.remedies")}
            </Link>
            <Link to="/legal/grievance" className={item} onClick={() => setOpen(false)}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-magenta/10 text-magenta"><LifeBuoy className="h-4 w-4" aria-hidden /></span>
              {t("help.legal")}
            </Link>
          </div>
        </div>
      )}
      <button
        ref={btnRef}
        type="button"
        aria-label={t("help.open")}
        aria-expanded={open}
        aria-controls="help-panel"
        onClick={() => setOpen((o) => !o)}
        className={open ? "group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#7A1F12] text-[#F3DE9E] shadow-lg ring-2 ring-gold/70 transition-transform hover:scale-105 active:scale-95" : "group relative flex h-16 w-16 items-center justify-center rounded-full outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-gold active:scale-95"}
      >
        {!open && <span className="sage-ping absolute inset-[10%] rounded-full ring-2 ring-[#E8B84A]/80 motion-reduce:hidden" aria-hidden />}
        {open ? <X className="relative h-6 w-6" aria-hidden /> : <ChakraIcon spin className="h-full w-full text-[#D9A227] [--chakra-hub:#7A1F12] [filter:drop-shadow(0_1px_0.5px_rgba(70,22,10,0.9))_drop-shadow(0_5px_6px_rgba(0,0,0,0.35))_drop-shadow(0_0_6px_rgba(242,193,78,0.5))]" />}
      </button>
    </div>
  );
}
