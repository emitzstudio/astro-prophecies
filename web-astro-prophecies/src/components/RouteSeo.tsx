import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { LOCKED_PREFIXES } from "@/config/locked";

const SITE = "https://astroprophecies.com";
const NOINDEX = ["/account", "/auth", "/admin", "/reports", "/consult", "/chat", ...LOCKED_PREFIXES];

const CRUMB: Record<string, string> = {
  software: "Free Astrology Software", calculators: "Calculators", famous: "Famous Charts", nations: "Countries & States", parties: "Political Parties",
  tarot: "Tarot", library: "Library", university: "University", learn: "Learn", legal: "Legal", lalkitab: "Lal Kitab", kp: "KP Astrology",
  prashna: "Prashna", vedic: "Vedic Astrology", remedies: "Remedies", panchang: "Panchang",
};

const DESC: Record<string, string> = {
  "/": "Astro Prophecies: free Kundli, Panchang, KP, Western, BaZi, numerology, tarot and graphology tools, a classic-texts library and a university of astrology, read with care.",
  "/software": "Free astrology software: Kundli, matching, KP, Prashna, Varshaphal, Lal Kitab, Nadi, Western, Chinese, Hellenistic, numerology, Vastu, tarot and graphology.",
  "/software/palmistry": "Palm reading in your browser: your palm photo with the classical lines and mounts marked, a gentle reading, life-area scorecard and approximate timing windows. Photos never leave your device. Directional guidance only.",
  "/software/graphology": "Signature and handwriting analysis in your browser: annotated signature, life-area scorecard, graphotherapy practices and suggested signatures. Guidance, not a guarantee.",
  "/software/astrology": "Free Vedic birth chart (Kundli) with dashas, yogas, divisional charts and clear readings from an astronomical engine.",
  "/software/numerology": "Numerology reading from your name and birth date: life path, destiny, soul urge and more.",
  "/software/vastu": "Vastu analysis for your home or office layout, with simple remedies.",
  "/software/tarot": "Tarot readings with clear card meanings, spreads and guidance.",
  "/panchang": "Daily Panchang: tithi, nakshatra, yoga, karana, sunrise, sunset and auspicious timings.",
  "/calculators": "Free astrology calculators: Sade Sati, Mangal Dosha, Kaal Sarp, gemstone and more.",
  "/library": "A library of classic astrology and Vedic texts to read online.",
  "/university": "University of Astro Prophecies: courses and certificates in jyotisha, tarot and allied sciences.",
  "/tarot": "Tarot: draw cards, learn the meanings and take the quiz.",
  "/remedies": "Traditional remedies and practices, offered as guidance and never as a guarantee.",
  "/nations": "Birth charts of nations, read through Vedic astrology.",
  "/parties": "Founding-date charts of political parties, for study from public-record dates.",
  "/famous": "Birth charts of famous people, with simple readings.",
  "/vedic": "Introduction to Vedic astrology (Jyotisha): the basics explained plainly.",
  "/chakras": "The seven chakras explained: meaning, location and balancing practices.",
  "/legal": "Terms, privacy and disclaimers for Astro Prophecies.",
};

function setMeta(sel: string, make: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(sel);
  if (!el) { el = make(); document.head.appendChild(el); }
  el.setAttribute(attr, value);
}

export function RouteSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
    const url = SITE + (path === "/" ? "/" : path);
    setMeta('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", url);
    setMeta('meta[property="og:url"]', () => { const m = document.createElement("meta"); m.setAttribute("property", "og:url"); return m; }, "content", url);
    const hidden = NOINDEX.some((p) => path === p || path.startsWith(p + "/"));
    const r = document.head.querySelector('meta[name="robots"]');
    if (hidden) setMeta('meta[name="robots"]', () => { const m = document.createElement("meta"); m.name = "robots"; return m; }, "content", "noindex, nofollow");
    else r?.remove();
    const d = DESC[path] ?? (path.startsWith("/software/") ? DESC["/software"] : undefined);
    if (d) {
      document.head.querySelector('meta[name="description"]')?.setAttribute("content", d);
      document.head.querySelector('meta[property="og:description"]')?.setAttribute("content", d);
    }
    // Titles are set by each page shell; mirror them to the social tags and rebuild
    // the per-route JSON-LD (breadcrumbs + page type) shortly after the page renders.
    const t = window.setTimeout(() => {
      const title = document.title;
      const desc = document.head.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
      const og = (k: string, v: string, attr = "property") => setMeta(`meta[${attr}="${k}"]`, () => { const m = document.createElement("meta"); m.setAttribute(attr, k); return m; }, "content", v);
      og("og:title", title); og("twitter:title", title); og("twitter:description", desc, "name");
      og("twitter:card", "summary_large_image", "name");
      og("og:image", SITE + "/brand/logo-v4-720.webp"); og("twitter:image", SITE + "/brand/logo-v4-720.webp", "name");
      document.head.querySelectorAll("script[data-route-ld]").forEach((n) => n.remove());
      if (hidden) return;
      const graph: Record<string, unknown>[] = [];
      const segs = path.split("/").filter(Boolean);
      if (segs.length) {
        graph.push({
          "@type": "BreadcrumbList",
          itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE + "/" }, ...segs.map((sg, i) => ({
            "@type": "ListItem", position: i + 2,
            name: i === segs.length - 1 ? title.split(" | ")[0].split(" – ")[0] : (CRUMB[sg] ?? sg.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase())),
            item: SITE + "/" + segs.slice(0, i + 1).join("/"),
          }))],
        });
        const head = title.split(" | ")[0];
        if (/^\/(famous|nations|parties|learn)\/[^/]+$/.test(path)) {
          graph.push({ "@type": "Article", headline: head, description: desc, url, inLanguage: "en", mainEntityOfPage: url, image: SITE + "/brand/logo-v4-720.webp",
            author: { "@type": "Organization", name: "Astro Prophecies" }, publisher: { "@type": "Organization", name: "Astro Prophecies", logo: { "@type": "ImageObject", url: SITE + "/icon-core.png" } } });
        } else if (/^\/(software|calculators)\/[^/]+$/.test(path)) {
          graph.push({ "@type": "WebApplication", name: head, description: desc, url, applicationCategory: "LifestyleApplication", operatingSystem: "Any (web browser)",
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } });
        } else {
          graph.push({ "@type": "WebPage", name: head, description: desc, url, isPartOf: { "@type": "WebSite", url: SITE + "/" } });
        }
      }
      if (!graph.length) return;
      const sc = document.createElement("script");
      sc.type = "application/ld+json"; sc.setAttribute("data-route-ld", "1");
      sc.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
      document.head.appendChild(sc);
    }, 400);
    return () => window.clearTimeout(t);
  }, [pathname]);
  return null;
}
