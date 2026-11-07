import { ACCESS_TOKEN_KEY } from "@/hooks/useAuth";

// Usage log (signed-in accounts only). Events are sent to our own backend; only the administrator can read them.
export type UsageItem = { type: "login" | "logout" | "time"; section?: string; secs?: number };

export function sendUsage(items: UsageItem[]) {
  const t = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (!t || !items.length) return;
  try {
    void fetch("/~api/usage/record", {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
      body: JSON.stringify({ items }),
    }).catch(() => {});
  } catch { /* never block the app */ }
}

const SECTION_NAMES: [string, string][] = [
  ["/software/", "Software studio"], ["/kundli", "Kundli"], ["/panchang", "Panchang"], ["/muhurat", "Muhurat"], ["/matching", "Matching"],
  ["/tarot", "Tarot"], ["/famous", "Famous charts"], ["/library", "Library"], ["/university", "University"], ["/learn", "Learn"],
  ["/remedies", "Remedies"], ["/calculators", "Calculators"], ["/numerology", "Numerology"], ["/vastu", "Vastu"], ["/prashna", "Prashna"],
  ["/chat", "AI astrologer chat"], ["/consult", "Consult"], ["/reports", "Reports"], ["/admin", "Admin"], ["/legal", "Legal"],
  ["/vedic", "Vedic"], ["/kp", "KP"], ["/western", "Western"], ["/chinese", "Chinese BaZi"], ["/hellenistic", "Hellenistic"], ["/nadi", "Nadi"],
  ["/chakras", "Chakras"], ["/nations", "Nations"], ["/account", "My account"], ["/charts", "My charts"],
];

/** Friendly section name for a page address. */
export function sectionFor(pathname: string): string {
  const p = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (p === "/") return "Home";
  if (p.startsWith("/software/")) {
    const k = p.split("/")[2] || "";
    return `Studio · ${k.charAt(0).toUpperCase()}${k.slice(1)}`;
  }
  for (const [pre, name] of SECTION_NAMES) if (p === pre.replace(/\/$/, "") || p.startsWith(pre.endsWith("/") ? pre : pre + "/")) return name;
  const seg = p.split("/")[1] || "Other";
  return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
}
