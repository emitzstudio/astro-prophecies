import { useEffect, useRef, useState } from "react";
import { Languages } from "lucide-react";
import { useLang, LANGS, type Lang } from "@/lib/i18n";
import { BACKEND_PATH } from "@/lib/chat";
import { decodeBirth } from "@/lib/astro/time";

/**
 * Site-wide content translation. English stays the source of truth in code;
 * when another language is selected, visible English text (and placeholder,
 * aria-label, title, alt) is swapped for a machine translation fetched from our
 * backend, which caches every string once for all visitors. Numbers are lifted
 * out as {1}, {2}… so times and degrees reuse one cached template. Switching
 * back to English restores the original text. Charts (SVG), code, form values
 * and anything marked data-no-translate are left untouched. Names and places
 * the visitor typed (saved charts, the chart in the URL) are swapped for {p1}…
 * before anything is sent, so personal data never reaches the server cache.
 */

const SKIP = "script,style,noscript,code,pre,textarea,svg,[data-no-translate],[contenteditable='true']";
const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
const HAS_WORD = /[A-Za-z]{2,}/;
const NUM = /\d+(?:[.:,]\d+)*/g;
const STORE = (l: Lang) => `ap.tr.v2.${l}`;

type Rec = { orig: string; shown: string };

function privateTokens(): string[] {
  const out = new Set<string>();
  const add = (s?: string) => {
    if (!s) return;
    const v = s.trim();
    if (v.length >= 2) out.add(v);
    for (const part of v.split(/[,·]/)) { const p = part.trim(); if (p.length >= 3) out.add(p); }
  };
  try {
    const saved = JSON.parse(localStorage.getItem("ap.charts.v1") || "[]") as { input?: { name?: string; place?: string } }[];
    for (const c of saved) { add(c.input?.name); add(c.input?.place); }
  } catch { /* ignore */ }
  const params = new URLSearchParams(window.location.search);
  const b = decodeBirth(window.location.search);
  if (b) { add(b.name); add(b.place); }
  for (const [k, v] of params) if (/^(n|p|name|place)\d?$|^[ab]n$|^[ab]p$/.test(k)) add(v);
  return [...out].sort((x, y) => y.length - x.length);
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function template(s: string, priv: string[]) {
  const ps: string[] = [];
  let key = s;
  for (const tok of priv) {
    if (!key.includes(tok)) continue;
    key = key.replace(new RegExp(escapeRe(tok), "g"), () => { ps.push(tok); return `\uE000${ps.length}\uE000`; });
  }
  const nums: string[] = [];
  key = key.replace(NUM, (m) => { nums.push(m); return `{${nums.length}}`; });
  key = key.replace(/\uE000(\d+)\uE000/g, (_, i) => `{p${i}}`);
  return { key, nums, ps };
}
function fill(tpl: string, nums: string[], ps: string[]) {
  return tpl
    .replace(/\{p(\d+)\}/g, (m, i) => ps[Number(i) - 1] ?? m)
    .replace(/\{(\d+)\}/g, (m, i) => nums[Number(i) - 1] ?? m);
}

class Translator {
  lang: Lang = "en";
  priv: string[] = [];
  privAt = "";
  cache = new Map<string, string>();
  texts = new Map<Text, Rec>();
  attrs = new Map<Element, Partial<Record<string, Rec>>>();
  queue = new Set<string>();
  failed = new Set<string>();
  inflight = 0;
  timer: number | undefined;
  saveTimer: number | undefined;
  observer: MutationObserver;
  onBusy: (n: number) => void;

  constructor(onBusy: (n: number) => void) {
    this.onBusy = onBusy;
    this.observer = new MutationObserver((ms) => this.onMutations(ms));
  }

  start(lang: Lang) {
    this.stop();
    this.lang = lang;
    if (lang === "en") return;
    try { this.cache = new Map(Object.entries(JSON.parse(localStorage.getItem(STORE(lang)) || "{}") as Record<string, string>)); } catch { this.cache = new Map(); }
    this.failed.clear();
    this.priv = privateTokens();
    this.walk(document.body);
    this.observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
  }

  stop() {
    this.observer.disconnect();
    window.clearTimeout(this.timer);
    this.queue.clear();
    for (const [node, r] of this.texts) if (node.data === r.shown && r.shown !== r.orig) node.data = r.orig;
    for (const [el, rs] of this.attrs) for (const [a, r] of Object.entries(rs)) if (r && el.getAttribute(a) === r.shown) el.setAttribute(a, r.orig);
    this.texts.clear();
    this.attrs.clear();
    this.observer.takeRecords();
    this.onBusy(0);
  }

  skipped(el: Element | null) { return !el || Boolean(el.closest(SKIP)); }

  walk(root: Node) {
    if (root.nodeType === Node.TEXT_NODE) { this.text(root as Text); return; }
    if (!(root instanceof Element)) return;
    if (this.skipped(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n instanceof Element && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n: Node | null = root;
    while (n) {
      if (n.nodeType === Node.TEXT_NODE) this.text(n as Text);
      else if (n instanceof Element) for (const a of ATTRS) if (n.hasAttribute(a)) this.attr(n, a);
      n = w.nextNode();
    }
  }

  lookup(orig: string): string | null {
    const lead = orig.match(/^\s*/)![0], trail = orig.match(/\s*$/)![0];
    const core = orig.trim();
    const loc = window.location.search + "|" + (localStorage.getItem("ap.charts.v1")?.length ?? 0);
    if (loc !== this.privAt) { this.priv = privateTokens(); this.privAt = loc; }
    const { key, nums, ps } = template(core, this.priv);
    if (!HAS_WORD.test(key.replace(/\{p\d+\}/g, "")) || key.length > 800) return orig;
    const hit = this.cache.get(key);
    if (hit !== undefined) return lead + fill(hit, nums, ps) + trail;
    if (!this.failed.has(key)) { this.queue.add(key); this.schedule(); }
    return null;
  }

  text(node: Text) {
    const prev = this.texts.get(node);
    if (prev && node.data === prev.shown) return; // our own write
    if (this.skipped(node.parentElement)) return;
    const orig = node.data;
    if (!HAS_WORD.test(orig)) { this.texts.delete(node); return; }
    const tr = this.lookup(orig);
    const shown = tr ?? orig;
    if (shown !== orig) node.data = shown;
    this.texts.set(node, { orig, shown });
  }

  attr(el: Element, a: string) {
    const v = el.getAttribute(a);
    const rs = this.attrs.get(el) ?? {};
    const prev = rs[a];
    if (v === null || (prev && v === prev.shown)) return;
    if (!HAS_WORD.test(v)) return;
    const tr = this.lookup(v);
    const shown = tr ?? v;
    if (shown !== v) el.setAttribute(a, shown);
    rs[a] = { orig: v, shown };
    this.attrs.set(el, rs);
  }

  onMutations(ms: MutationRecord[]) {
    for (const m of ms) {
      if (m.type === "characterData") this.text(m.target as Text);
      else if (m.type === "attributes" && m.attributeName && m.target instanceof Element && !this.skipped(m.target)) this.attr(m.target, m.attributeName);
      else m.addedNodes.forEach((n) => this.walk(n));
    }
    if (this.texts.size > 5000) for (const n of this.texts.keys()) if (!n.isConnected) this.texts.delete(n);
    if (this.attrs.size > 2000) for (const e of this.attrs.keys()) if (!e.isConnected) this.attrs.delete(e);
  }

  schedule() {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.flush(), 120);
    this.onBusy(this.queue.size + this.inflight);
  }

  async flush() {
    if (!this.queue.size || this.inflight >= 3) return;
    const lang = this.lang;
    const batch = [...this.queue].slice(0, 60);
    batch.forEach((k) => this.queue.delete(k));
    this.inflight++;
    this.onBusy(this.queue.size + this.inflight);
    try {
      const r = await fetch(`${BACKEND_PATH}/translate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, texts: batch }) });
      const data = r.ok ? ((await r.json()) as { translations?: Record<string, string> }) : {};
      if (lang !== this.lang) return;
      const got = data.translations ?? {};
      for (const k of batch) { if (got[k] !== undefined) this.cache.set(k, got[k]); else this.failed.add(k); }
      this.save();
      this.reapply();
    } catch {
      batch.forEach((k) => this.failed.add(k));
    } finally {
      this.inflight--;
      if (this.queue.size) this.flush();
      this.onBusy(this.queue.size + this.inflight);
    }
  }

  reapply() {
    for (const [node, r] of this.texts) {
      if (!node.isConnected || node.data !== r.shown || r.shown !== r.orig) continue;
      const tr = this.lookup(r.orig);
      if (tr && tr !== r.orig) { node.data = tr; r.shown = tr; }
    }
    for (const [el, rs] of this.attrs) for (const [a, r] of Object.entries(rs)) {
      if (!r || el.getAttribute(a) !== r.shown || r.shown !== r.orig) continue;
      const tr = this.lookup(r.orig);
      if (tr && tr !== r.orig) { el.setAttribute(a, tr); r.shown = tr; }
    }
    this.observer.takeRecords();
  }

  save() {
    window.clearTimeout(this.saveTimer);
    const lang = this.lang;
    this.saveTimer = window.setTimeout(() => {
      try {
        const entries = [...this.cache.entries()].slice(-6000);
        localStorage.setItem(STORE(lang), JSON.stringify(Object.fromEntries(entries)));
      } catch { /* storage full or blocked */ }
    }, 800);
  }
}

export function PageTranslator() {
  const { lang } = useLang();
  const [busy, setBusy] = useState(0);
  const ref = useRef<Translator | null>(null);
  useEffect(() => {
    ref.current ??= new Translator(setBusy);
    const tr = ref.current;
    // Let React paint the new language's chrome first.
    const id = window.setTimeout(() => tr.start(lang), 0);
    return () => { window.clearTimeout(id); tr.stop(); };
  }, [lang]);
  if (lang === "en" || busy === 0) return null;
  const native = LANGS.find((l) => l.code === lang)?.native ?? "";
  return (
    <div data-no-translate role="status" className="pointer-events-none fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full bg-cosmic px-3 py-1.5 text-xs font-semibold text-cream shadow-lg">
      <Languages className="h-3.5 w-3.5 animate-pulse" aria-hidden /> {native}…
    </div>
  );
}
