import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { sectionFor, sendUsage, type UsageItem } from "@/lib/usage";

const SID_KEY = "ap.usage.sid";

/** Logs sign-in and active minutes per section for the signed-in account. Renders nothing. */
export function UsageTracker() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const section = sectionFor(pathname);
  const secRef = useRef(section);
  const acc = useRef<Record<string, number>>({});
  const last = useRef(Date.now());
  const uid = user?.id ?? null;

  const bank = () => {
    const now = Date.now();
    const dt = Math.min(20, (now - last.current) / 1000);
    last.current = now;
    if (document.visibilityState === "visible" && uid) acc.current[secRef.current] = (acc.current[secRef.current] ?? 0) + dt;
  };
  const flush = () => {
    bank();
    const items: UsageItem[] = Object.entries(acc.current).filter(([, s]) => s >= 1).map(([sec, s]) => ({ type: "time", section: sec, secs: Math.round(s) }));
    acc.current = {};
    if (items.length) sendUsage(items);
  };

  // Section change: bank the time spent so far under the old section.
  useEffect(() => { bank(); secRef.current = section; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [section]);

  // New browser session while signed in: log it once.
  useEffect(() => {
    if (!uid) return;
    if (!sessionStorage.getItem(SID_KEY)) {
      sessionStorage.setItem(SID_KEY, String(Date.now()));
      sendUsage([{ type: "login" }]);
    }
    last.current = Date.now();
    const tick = window.setInterval(flush, 30_000);
    const vis = () => { if (document.visibilityState === "hidden") flush(); else last.current = Date.now(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("pagehide", flush);
    return () => { window.clearInterval(tick); document.removeEventListener("visibilitychange", vis); window.removeEventListener("pagehide", flush); flush(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  return null;
}
