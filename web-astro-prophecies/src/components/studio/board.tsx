// Customisable workspace shared by every studio, tab and window.
//
// Every top-level window (Pane, method note, number tile) registers with the tab's board.
// Until the user customises, the tab keeps its designed layout. The first drag (by the title)
// or × measures that layout into a 48-column snap grid and from then on each window sits in
// its own grid rectangle, saved per program and tab on this device.
//
// Rules: windows never overlap. A drop is accepted only on blank space; when the space is a
// little small the window shrinks (down to half its width/height) to fit, otherwise it goes
// back where it came from. Right-click on blank space opens the tab's catalogue: everything the
// tab can show, grouped in submenus with tick boxes, so several windows can be added at once.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Bookmark, BookmarkPlus, Check, ChevronRight, GripHorizontal, LayoutGrid, Palette, Plus, Replace, RotateCcw, Rows3, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const COLS = 48;
/** Height of one grid row in CSS px. */
export const ROW = 8;
/** Gutter inside each slot (half the visible gap between windows). */
const PAD = 4;
/** Blank rows kept below the last window so there is always somewhere to drop. */
const EXTRA_ROWS = 22;
const DEFAULT_SIZE = { w: 24, h: 40 };

export interface Rect { x: number; y: number; w: number; h: number }
type Saved = Rect & { hidden?: boolean };
export type BoardLayout = Record<string, Saved>;
interface Entry { title: string; el: HTMLElement | null; hint?: { w: number; h: number } }

/** One thing the tab can show. `builtin` is the board key of a window of the designed layout; anything else is an extra. */
export interface CatalogItem { id: string; title: string; builtin?: string; note?: string }
export interface CatalogGroup { label: string; items: CatalogItem[] }
/** Colours the user picked for one window (right-click its title). */
export interface WindowLook { ink?: string; bg?: string }
/** A named arrangement the user saved for this tab. */
export interface SavedLayout { name: string; at: number; layout: BoardLayout; extras: string[]; styles: Record<string, WindowLook> }
/** Board key of an extra window added from the catalogue. */
export const extraKey = (id: string) => `x:${id}`;

const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Largest rectangle anchored at the requested spot that touches no other window. It may shrink
 * to half the requested width and height ("a little smaller"); anything smaller is refused.
 */
export function fitAt(r: Rect, others: Rect[]): Rect | null {
  const minW = Math.min(r.w, Math.max(3, Math.ceil(r.w / 2)));
  const minH = Math.min(r.h, Math.max(6, Math.ceil(r.h / 2)));
  const x = clamp(r.x, 0, Math.max(0, COLS - r.w));
  const y = Math.max(0, r.y);
  let best: Rect | null = null;
  for (let w = Math.min(r.w, COLS - x); w >= minW; w--) {
    for (let h = r.h; h >= minH; h--) {
      if (best && w * h <= best.w * best.h) break;
      const c = { x, y, w, h };
      if (!others.some((o) => hit(c, o))) { best = c; break; }
    }
  }
  return best;
}

/** First blank spot (top to bottom, left to right) that holds the window at full size. */
export function findSpot(size: { w: number; h: number }, others: Rect[]): Rect {
  const w = Math.min(size.w, COLS);
  for (let y = 0; y < 5000; y++) {
    for (let x = 0; x + w <= COLS; x++) {
      const c = { x, y, w, h: size.h };
      if (!others.some((o) => hit(c, o))) return c;
    }
  }
  return { x: 0, y: Math.max(0, ...others.map((o) => o.y + o.h)), w, h: size.h };
}

function read(key: string): BoardLayout | null {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as BoardLayout) : null; } catch { return null; }
}

export class BoardStore {
  readonly storageKey: string;
  layout: BoardLayout | null;
  readonly entries = new Map<string, Entry>();
  readonly slots = new Map<string, HTMLElement>();
  /** Set by the Board: measures the designed layout into grid rectangles. */
  snapshot: (() => BoardLayout) | null = null;
  /** Set by the Board: starts moving a window from its title. */
  startDrag: ((key: string, e: ReactPointerEvent) => void) | null = null;
  /** Set by the Board: starts resizing a window from its corner. */
  startResize: ((key: string, e: ReactPointerEvent) => void) | null = null;
  /** Extra windows the user added from the catalogue (ids, in the order added). */
  extras: string[];
  /** Set by the tab: everything it can show. */
  catalog: CatalogGroup[] | null = null;
  /** Where the next added window should go (the right-clicked grid cell). */
  dropCell: { x: number; y: number } | null = null;
  /** Exact rectangle for a window that replaces another one. */
  placeFor: { key: string; rect: Rect } | null = null;
  /** Per-window colours. */
  styles: Record<string, WindowLook>;
  /** "Save layout as…" box is open. */
  saving = false;
  private listeners = new Set<() => void>();
  private v = 0;

  constructor(id: string) {
    this.storageKey = `ap.board.v2:${id}`;
    this.layout = read(this.storageKey);
    let ex: string[] = [];
    try { const v = localStorage.getItem(`${this.storageKey}:extras`); ex = v ? (JSON.parse(v) as string[]) : []; } catch { /* storage blocked */ }
    this.extras = Array.isArray(ex) ? ex : [];
    let st: Record<string, WindowLook> = {};
    try { const v = localStorage.getItem(`${this.storageKey}:styles`); st = v ? (JSON.parse(v) as Record<string, WindowLook>) : {}; } catch { /* storage blocked */ }
    this.styles = st && typeof st === "object" ? st : {};
  }
  private get savedKey() { return `ap.layouts.v1:${this.storageKey}`; }
  setStyles(next: Record<string, WindowLook>) {
    this.styles = next;
    try { if (Object.keys(next).length) localStorage.setItem(`${this.storageKey}:styles`, JSON.stringify(next)); else localStorage.removeItem(`${this.storageKey}:styles`); } catch { /* storage full or blocked */ }
    this.emit();
  }
  setStyle(k: string, look: WindowLook | null) {
    const next = { ...this.styles };
    const merged = look ? { ...next[k], ...look } : null;
    if (!merged || (!merged.ink && !merged.bg)) delete next[k]; else next[k] = merged;
    this.setStyles(next);
  }
  savedLayouts(): SavedLayout[] {
    try { const v = localStorage.getItem(this.savedKey); const a = v ? (JSON.parse(v) as SavedLayout[]) : []; return Array.isArray(a) ? a : []; } catch { return []; }
  }
  private writeSaved(list: SavedLayout[]) {
    try { if (list.length) localStorage.setItem(this.savedKey, JSON.stringify(list)); else localStorage.removeItem(this.savedKey); } catch { toast.error("Could not save: this browser's storage is full or blocked"); }
    this.emit();
  }
  setSaving(v: boolean) { this.saving = v; this.emit(); }
  /** Saves the current arrangement (the designed one is measured first) under a name; same name overwrites. */
  saveAs(name: string) {
    const layout = this.layout ?? this.snapshot?.();
    if (!layout || !Object.keys(layout).length) { toast.error("Open a chart first, then save its layout"); return false; }
    const item: SavedLayout = { name, at: Date.now(), layout, extras: [...this.extras], styles: { ...this.styles } };
    this.writeSaved([item, ...this.savedLayouts().filter((l) => l.name.toLowerCase() !== name.toLowerCase())].slice(0, 24));
    toast.success(`Layout “${name}” saved`, { description: "Open it any time from Layout › My layouts." });
    return true;
  }
  loadSaved(name: string) {
    const item = this.savedLayouts().find((l) => l.name === name);
    if (!item) return;
    this.setStyles(item.styles ?? {});
    this.setExtras(item.extras ?? []);
    this.setLayout(item.layout);
    toast.success(`Layout “${name}” opened`);
  }
  deleteSaved(name: string) {
    this.writeSaved(this.savedLayouts().filter((l) => l.name !== name));
    toast(`Layout “${name}” deleted`);
  }
  /** Puts another catalogue item exactly where window `k` is (the right-click "Replace with"). */
  replace(k: string, it: CatalogItem) {
    const l = this.layout ?? this.snapshot?.();
    if (!l?.[k]) return;
    const rect = { x: l[k].x, y: l[k].y, w: l[k].w, h: l[k].h };
    const target = it.builtin ?? extraKey(it.id);
    if (target === k) return;
    const next: BoardLayout = { ...l };
    let extras = this.extras;
    const targetOn = !!l[target] && !l[target].hidden && (this.entries.has(target));
    if (targetOn) {
      // Already on screen: the two windows swap places.
      next[target] = rect;
      next[k] = { x: l[target].x, y: l[target].y, w: l[target].w, h: l[target].h };
    } else {
      if (k.startsWith("x:")) { delete next[k]; extras = extras.filter((id) => extraKey(id) !== k); }
      else next[k] = { ...rect, hidden: true };
      if (it.builtin) next[target] = rect;
      else { delete next[target]; this.placeFor = { key: target, rect }; if (!extras.includes(it.id)) extras = [...extras, it.id]; }
    }
    this.setLayout(next);
    if (extras !== this.extras) this.setExtras(extras);
  }
  setExtras(list: string[]) {
    this.extras = list;
    try { if (list.length) localStorage.setItem(`${this.storageKey}:extras`, JSON.stringify(list)); else localStorage.removeItem(`${this.storageKey}:extras`); } catch { /* storage full or blocked */ }
    this.emit();
  }
  setCatalog(c: CatalogGroup[] | null) { this.catalog = c; this.emit(); }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  getVersion = () => this.v;
  private emit() { this.v++; this.listeners.forEach((f) => f()); }

  setLayout(l: BoardLayout | null) {
    this.layout = l;
    try { if (l) localStorage.setItem(this.storageKey, JSON.stringify(l)); else localStorage.removeItem(this.storageKey); } catch { /* storage full or blocked */ }
    this.emit();
  }
  register(base: string, title: string, hint?: { w: number; h: number }) {
    let k = base;
    for (let n = 2; this.entries.has(k); n++) k = `${base} #${n}`;
    this.entries.set(k, { title, el: null, hint });
    this.emit();
    return k;
  }
  unregister(k: string) { this.entries.delete(k); this.slots.delete(k); this.emit(); }
  setTitle(k: string, title: string) { const e = this.entries.get(k); if (e) e.title = title; }
  setEl(k: string, el: HTMLElement | null) { const e = this.entries.get(k); if (e) e.el = el; }
  setSlot(k: string, el: HTMLElement | null) {
    if (el) { if (this.slots.get(k) === el) return; this.slots.set(k, el); }
    else { if (!this.slots.has(k)) return; this.slots.delete(k); }
    this.emit();
  }
  close(k: string, quiet?: boolean) {
    const l = this.layout ?? this.snapshot?.();
    if (!l) return;
    const title = this.entries.get(k)?.title ?? "Window";
    if (k.startsWith("x:")) {
      // Extras leave the screen entirely; the catalogue can add them again.
      const next = { ...l };
      delete next[k];
      this.setLayout(next);
      this.setExtras(this.extras.filter((id) => extraKey(id) !== k));
    } else {
      this.setLayout({ ...l, [k]: { ...(l[k] ?? { x: 0, y: 0, ...DEFAULT_SIZE }), hidden: true } });
    }
    if (!quiet) toast(`“${title}” removed`, { description: "Right-click on any blank space to add it back." });
  }
  /** Adds an extra window from the catalogue (switches the tab to the free layout first). */
  addExtra(id: string, cell: { x: number; y: number } | null) {
    if (this.extras.includes(id)) return;
    if (!this.layout) { const l = this.snapshot?.(); if (!l) return; this.setLayout(l); }
    this.dropCell = cell;
    this.setExtras([...this.extras, id]);
  }
  reset() { this.setExtras([]); this.setStyles({}); this.setLayout(null); }
}

const BoardCtx = createContext<BoardStore | null>(null);
const InItem = createContext(false);
const noopSub = () => () => {};
const zero = () => 0;

/** Desktop breakpoint: the free layout applies from 1024px; phones keep the stacked design. */
const LG = "(min-width: 1024px)";
export function useWideScreen() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(LG); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(LG).matches,
    () => true,
  );
}

export function useBoardStore(id: string) {
  return useMemo(() => new BoardStore(id), [id]);
}

/** The tab's board on desktop (null on phones or outside a studio). */
export function useBoard() {
  const store = useContext(BoardCtx);
  useSyncExternalStore(store?.subscribe ?? noopSub, store?.getVersion ?? zero);
  return store;
}

/** Gives the board this tab's catalogue for the right-click menu. Pass a stable (memoised) list. */
export function useBoardCatalog(groups: CatalogGroup[] | null) {
  const store = useContext(BoardCtx);
  useEffect(() => {
    if (!store) return;
    store.setCatalog(groups);
    return () => store.setCatalog(null);
  }, [store, groups]);
}
/** True once the user has customised this tab (on desktop). */
export function useBoardCustom(store: BoardStore) {
  useSyncExternalStore(store.subscribe, store.getVersion);
  const wide = useWideScreen();
  return wide && !!store.layout;
}

export interface BoardItem {
  on: boolean;
  /** Children of this window must not register themselves (decided at render, before registration). */
  inside: boolean;
  custom: boolean;
  hidden: boolean;
  slot: HTMLElement | null;
  ref: (el: HTMLElement | null) => void;
  onGrab: (e: ReactPointerEvent) => void;
  /** Starts resizing from the window's corner (also works before the tab is customised). */
  onResize: (e: ReactPointerEvent) => void;
  close: () => void;
  /** Board key of this window (for its right-click menu). */
  wkey: string | null;
  /** Colours the user picked for this window. */
  look: WindowLook | undefined;
}

/** Registers one window with the tab's board. Nested windows (inside another) stay put. */
export function useBoardItem(base: string | undefined, title: string, hint?: { w: number; h: number }): BoardItem {
  const store = useContext(BoardCtx);
  const nested = useContext(InItem);
  const active = !!store && !nested && !!base;
  const [key, setKey] = useState<string | null>(null);
  const hintRef = useRef(hint);
  useLayoutEffect(() => {
    if (!active || !store || !base) return;
    const k = store.register(base, title, hintRef.current);
    setKey(k);
    return () => { store.unregister(k); setKey(null); };
    // The title is kept current by the effect below; re-registering on every title change would move the window.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, store, base]);
  useEffect(() => { if (key && store) store.setTitle(key, title); }, [key, store, title]);
  useSyncExternalStore(store?.subscribe ?? noopSub, store?.getVersion ?? zero);
  const ref = useCallback((el: HTMLElement | null) => { if (key && store) store.setEl(key, el); }, [key, store]);
  const on = active && !!key;
  const custom = on && !!store?.layout;
  return {
    on, custom, inside: nested || active,
    hidden: custom && !!store!.layout![key!]?.hidden,
    slot: on && key ? store!.slots.get(key) ?? null : null,
    ref,
    onGrab: (e) => { if (on && key) store!.startDrag?.(key, e); },
    onResize: (e) => { e.stopPropagation(); if (on && key) store!.startResize?.(key, e); },
    close: () => { if (on && key) store!.close(key); },
    wkey: on ? key : null,
    look: on && key ? store!.styles[key] : undefined,
  };
}

/** Renders a registered window in place, or inside its grid slot once the tab is customised. */
export function placeItem(b: BoardItem, node: ReactNode) {
  const wrapped = <InItem.Provider value={b.inside}>{node}</InItem.Provider>;
  if (!b.custom) return wrapped;
  if (b.hidden || !b.slot) return null;
  return createPortal(wrapped, b.slot);
}

/** Close button shown in window headers on desktop. */
export function BoardClose({ onClose, title, className }: { onClose: () => void; title: string; className?: string }) {
  return (
    <button type="button" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} aria-label={`Remove ${title} from this screen`} title="Remove from this screen (right-click blank space to add it back)"
      className={cn("-mr-1 grid h-5 w-5 shrink-0 place-items-center rounded opacity-55 transition hover:bg-black/10 hover:opacity-100 focus-visible:opacity-100 print:hidden", className)}>
      <X className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}

/** Window without a title bar (method note, number tile): a thin grab bar appears on hover in the free layout. */
export function placeTile(b: BoardItem, node: ReactNode, title: string) {
  if (!b.custom) return placeItem(b, node);
  return placeItem(b, (
    <div className="group/tile relative h-full overflow-auto rounded-[6px] [&>*]:min-h-full">
      <div onPointerDown={b.onGrab} className="absolute inset-x-0 top-0 z-10 flex h-5 !min-h-0 cursor-grab items-center gap-1 rounded-t-[6px] bg-[var(--st-head)]/95 px-1.5 text-[10.5px] font-semibold text-[var(--st-ink)]/75 opacity-0 transition-opacity focus-within:opacity-100 group-hover/tile:opacity-100 active:cursor-grabbing print:hidden">
        <GripHorizontal className="h-3 w-3" aria-hidden /><span className="min-w-0 flex-1 truncate">{title}</span>
        <BoardClose onClose={b.close} title={title} />
      </div>
      {node}
    </div>
  ));
}

interface DragState {
  kind: "move" | "resize";
  key: string;
  sx: number; sy: number;
  cx: number; cy: number;
  ox: number; oy: number;
  started: boolean;
  last: Rect | null;
}
interface DragView { kind: "move" | "resize"; key: string; left: number; top: number; width: number; preview: Rect | null; ok: boolean; shrunk: boolean }
interface MenuState { x: number; y: number; cell: { x: number; y: number } | null; win?: string }

const box = (r: Rect) => ({ left: `${(r.x / COLS) * 100}%`, top: r.y * ROW, width: `${(r.w / COLS) * 100}%`, height: r.h * ROW, padding: PAD });

/** The tab's workspace: the designed layout until customised, then the free grid. */
export function Board({ store, children, fill }: { store: BoardStore; children: ReactNode; fill?: boolean }) {
  useSyncExternalStore(store.subscribe, store.getVersion);
  const wide = useWideScreen();
  const custom = wide && !!store.layout;
  const boardRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const raf = useRef(0);
  const [drag, setDrag] = useState<DragView | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [leftEmpty, setLeftEmpty] = useState(false);
  const refFns = useMemo(() => new Map<string, (el: HTMLDivElement | null) => void>(), [store]);
  const slotRef = (k: string) => {
    let f = refFns.get(k);
    if (!f) { f = (el) => store.setSlot(k, el); refFns.set(k, f); }
    return f;
  };

  const layout = store.layout ?? {};
  const visible = custom ? [...store.entries.keys()].filter((k) => layout[k] && !layout[k].hidden) : [];
  const others = (except: string) => visible.filter((k) => k !== except).map((k) => layout[k]);

  // Windows that appear later (Ask AI, a new chart's panes) or collide get a blank spot.
  useLayoutEffect(() => {
    if (!custom || !store.layout) return;
    const l = store.layout;
    const keys = [...store.entries.keys()].filter((k) => !l[k]?.hidden);
    const known = keys.filter((k) => l[k]).sort((a, b) => l[a].y - l[b].y || l[a].x - l[b].x);
    const fresh = keys.filter((k) => !l[k]);
    const placed: Rect[] = [];
    const next: BoardLayout = { ...l };
    let changed = false;
    for (const k of known) {
      const r = l[k];
      if (r.x + r.w > COLS || placed.some((p) => hit(p, r))) { next[k] = findSpot(r, placed); changed = true; }
      placed.push(next[k]);
    }
    for (const k of fresh) {
      const size = store.entries.get(k)?.hint ?? DEFAULT_SIZE;
      const pf = store.placeFor;
      if (pf && pf.key === k && !placed.some((p) => hit(p, pf.rect))) {
        store.placeFor = null;
        next[k] = pf.rect;
        placed.push(pf.rect);
        changed = true;
        continue;
      }
      const cell = store.dropCell;
      store.dropCell = null;
      next[k] = (cell && fitAt({ ...size, x: Math.min(cell.x, COLS - Math.min(size.w, COLS)), y: cell.y }, placed)) || findSpot(size, placed);
      placed.push(next[k]);
      changed = true;
    }
    if (changed) store.setLayout(next);
  });

  // Hide the leftover flow (empty grids) once every window has moved onto the board.
  useEffect(() => {
    const el = flowRef.current;
    if (!el || !custom) { setLeftEmpty(false); return; }
    const check = () => setLeftEmpty(!(el.textContent ?? "").trim() && !el.querySelector("svg,img,input,select,textarea,canvas,button"));
    check();
    const mo = new MutationObserver(check);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [custom]);

  const toBoard = (cx: number, cy: number) => {
    const el = boardRef.current;
    if (!el || !el.offsetWidth) return null;
    const r = el.getBoundingClientRect();
    const s = r.width / el.offsetWidth || 1;
    return { x: (cx - r.left) / s, y: (cy - r.top) / s, colW: el.offsetWidth / COLS };
  };

  useEffect(() => {
    store.snapshot = () => {
      const root = flowRef.current;
      const l: BoardLayout = {};
      if (!root || !root.offsetWidth) return l;
      const rr = root.getBoundingClientRect();
      const s = rr.width / root.offsetWidth || 1;
      const colW = root.offsetWidth / COLS;
      const items = [...store.entries]
        .map(([k, e]) => ({ k, r: e.el?.getBoundingClientRect() }))
        .filter((i): i is { k: string; r: DOMRect } => !!i.r && i.r.width > 0 && i.r.height > 0)
        .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
      const placed: Rect[] = [];
      for (const { k, r } of items) {
        const x = clamp(Math.round((r.left - rr.left) / s / colW), 0, COLS - 4);
        const w = clamp(Math.round((r.right - rr.left) / s / colW) - x, 4, COLS - x);
        const y = Math.max(0, Math.round((r.top - rr.top) / s / ROW));
        const h = Math.max(5, Math.round((r.bottom - rr.top) / s / ROW) - y);
        let c = { x, y, w, h };
        while (placed.some((p) => hit(p, c))) c = { ...c, y: c.y + 1 };
        placed.push(c);
        l[k] = c;
      }
      return l;
    };
    return () => { store.snapshot = null; };
  });

  const compute = () => {
    raf.current = 0;
    const d = dragRef.current;
    const l = store.layout;
    if (!d || !d.started || !l?.[d.key]) return;
    const p = toBoard(d.cx, d.cy);
    if (!p) return;
    const orig = l[d.key];
    const obstacles = Object.entries(l).filter(([k, r]) => k !== d.key && !r.hidden && store.entries.has(k)).map(([, r]) => r);
    if (d.kind === "move") {
      const want = { x: clamp(Math.round((p.x - d.ox) / p.colW), 0, COLS - orig.w), y: Math.max(0, Math.round((p.y - d.oy) / ROW)), w: orig.w, h: orig.h };
      const fit = fitAt(want, obstacles);
      d.last = fit;
      setDrag({ kind: "move", key: d.key, left: p.x - d.ox, top: p.y - d.oy, width: orig.w * p.colW, preview: fit ?? want, ok: !!fit, shrunk: !!fit && (fit.w < orig.w || fit.h < orig.h) });
    } else {
      const want = { x: orig.x, y: orig.y, w: clamp(Math.round(p.x / p.colW) - orig.x, 6, COLS - orig.x), h: Math.max(6, Math.round(p.y / ROW) - orig.y) };
      if (!obstacles.some((o) => hit(o, want))) d.last = want;
      setDrag({ kind: "resize", key: d.key, left: 0, top: 0, width: 0, preview: d.last ?? orig, ok: true, shrunk: false });
    }
  };
  const schedule = () => { if (!raf.current) raf.current = requestAnimationFrame(compute); };

  const begin = (kind: DragState["kind"], key: string, e: ReactPointerEvent, origin: HTMLElement | null | undefined) => {
    if (e.button !== 0 || !wide) return;
    const t = e.target as HTMLElement;
    if (kind === "move" && t.closest("button,a,input,select,textarea,label,[role=tab],[role=tablist]")) return;
    const ir = origin?.getBoundingClientRect();
    const root = (store.layout ? boardRef.current : flowRef.current) ?? flowRef.current;
    const s = root && root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1;
    dragRef.current = {
      kind, key, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY,
      ox: ir ? (e.clientX - ir.left) / s : 0, oy: ir ? (e.clientY - ir.top) / s : 0, started: false, last: null,
    };
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      d.cx = ev.clientX; d.cy = ev.clientY;
      if (!d.started) {
        if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 5) return;
        if (!store.layout) { const l = store.snapshot?.(); if (!l || !l[d.key]) { end(); return; } store.setLayout(l); }
        d.started = true;
        document.body.style.cursor = d.kind === "move" ? "grabbing" : "nwse-resize";
        document.body.style.userSelect = "none";
      }
      // Scroll the workspace when dragging near its top or bottom edge.
      const main = boardRef.current?.closest("main");
      if (main) {
        const mr = main.getBoundingClientRect();
        if (ev.clientY > mr.bottom - 40) main.scrollBy(0, 16);
        else if (ev.clientY < mr.top + 40) main.scrollBy(0, -16);
      }
      schedule();
    };
    const up = () => {
      const d = dragRef.current;
      if (d?.started && store.layout) {
        const l = store.layout;
        if (d.last) {
          store.setLayout({ ...l, [d.key]: { ...d.last } });
          if (d.kind === "move" && (d.last.w < l[d.key].w || d.last.h < l[d.key].h)) toast("Window made a little smaller to fit the space");
        } else if (d.kind === "move") {
          toast("Not enough blank space there", { description: "The window went back to where it was." });
        }
      }
      end();
    };
    const key2 = (ev: KeyboardEvent) => { if (ev.key === "Escape") { dragRef.current = null; end(); } };
    const end = () => {
      dragRef.current = null;
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = 0;
      setDrag(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key2);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key2);
  };

  useEffect(() => {
    store.startDrag = (key, e) => begin("move", key, e, store.layout ? store.slots.get(key) : store.entries.get(key)?.el);
    store.startResize = (key, e) => begin("resize", key, e, store.layout ? store.slots.get(key) : store.entries.get(key)?.el);
    return () => { store.startDrag = null; store.startResize = null; };
  });

  const onContext = (e: ReactMouseEvent) => {
    if (!wide) return;
    const t = e.target as HTMLElement;
    // Blank space or a window's title strip opens the menu; window contents keep the browser's own menu.
    if (t.closest("input,textarea,select,a,button,[contenteditable=true]")) return;
    // A window's title strip or a chart opens that window's own menu (replace, colours, remove).
    const win = t.closest<HTMLElement>("[data-wkey]");
    const onTitle = !!t.closest(".st-whead");
    if (win && (onTitle || t.closest("[data-chart]"))) {
      e.preventDefault();
      setMenu({ x: e.clientX, y: e.clientY, cell: null, win: win.dataset.wkey });
      return;
    }
    if (t.closest("[data-board-item]") && !onTitle) return;
    e.preventDefault();
    const p = custom ? toBoard(e.clientX, e.clientY) : null;
    setMenu({ x: e.clientX, y: e.clientY, cell: p ? { x: clamp(Math.floor(p.x / p.colW), 0, COLS - 1), y: Math.max(0, Math.floor(p.y / ROW)) } : null });
  };

  const addBack = (k: string, cell: MenuState["cell"]) => {
    const l = store.layout;
    if (!l?.[k]) return;
    const r = l[k];
    const obstacles = others(k);
    const fit = (cell && fitAt({ ...r, x: Math.min(cell.x, COLS - r.w), y: cell.y }, obstacles)) || fitAt(r, obstacles);
    const spot = fit ?? findSpot(r, obstacles);
    if (!fit) toast("Not enough blank space there", { description: "Added at the first free space instead." });
    store.setLayout({ ...l, [k]: { x: spot.x, y: spot.y, w: spot.w, h: spot.h } });
  };
  const closeGaps = () => {
    const l = store.layout;
    if (!l) return;
    const next: BoardLayout = { ...l };
    const placed: Rect[] = [];
    [...visible].sort((a, b) => l[a].y - l[b].y || l[a].x - l[b].x).forEach((k) => {
      const r = { ...l[k] };
      while (r.y > 0 && !placed.some((p) => hit(p, { ...r, y: r.y - 1 }))) r.y--;
      placed.push(r);
      next[k] = r;
    });
    store.setLayout(next);
  };

  const catalog = store.catalog;
  const builtinKeys = new Set((catalog ?? []).flatMap((g) => g.items.map((i) => i.builtin).filter((b): b is string => !!b)));
  const removed = custom ? [...store.entries].filter(([k]) => layout[k]?.hidden && !builtinKeys.has(k)) : [];
  const isOn = (it: CatalogItem) => (it.builtin ? store.entries.has(it.builtin) && !layout[it.builtin]?.hidden : store.extras.includes(it.id));
  const toggle = (it: CatalogItem) => {
    if (it.builtin) {
      if (!store.entries.has(it.builtin)) return;
      if (isOn(it)) store.close(it.builtin, true);
      else addBack(it.builtin, menu?.cell ?? null);
    } else if (store.extras.includes(it.id)) store.close(extraKey(it.id), true);
    else store.addExtra(it.id, menu?.cell ?? null);
  };
  const bottom = Math.max(0, ...visible.map((k) => layout[k].y + layout[k].h), drag?.preview ? drag.preview.y + drag.preview.h : 0);

  return (
    <BoardCtx.Provider value={wide ? store : null}>
      <div className={cn(fill && !custom && "lg:h-full")}>
        {custom && (
          <div ref={boardRef} onContextMenu={onContext} className="relative -m-1 print:m-0" style={{ height: (bottom + EXTRA_ROWS) * ROW }}>
            {drag?.preview && drag.kind === "move" && (
              <div aria-hidden className="pointer-events-none absolute z-40 transition-[left,top,width,height] duration-75" style={box(drag.preview)}>
                <div className={cn("flex h-full items-center justify-center rounded-[6px] border-2 border-dashed",
                  !drag.ok ? "border-[#B3261E] bg-[#B3261E]/10" : drag.shrunk ? "border-[#C98A12] bg-[#C98A12]/12" : "border-[var(--st-accent)] bg-[var(--st-accent)]/12")}>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow", !drag.ok ? "bg-[#B3261E]" : drag.shrunk ? "bg-[#A36E06]" : "bg-[var(--st-accent)]")}>
                    {!drag.ok ? "No room here · goes back" : drag.shrunk ? "Fits a little smaller" : "Drop here"}
                  </span>
                </div>
              </div>
            )}
            {visible.map((k) => {
              const moving = drag?.kind === "move" && drag.key === k;
              const r = drag?.kind === "resize" && drag.key === k && drag.preview ? drag.preview : layout[k];
              const style = moving
                ? { left: drag.left, top: drag.top, width: drag.width, height: layout[k].h * ROW, padding: PAD }
                : box(r);
              return (
                <div key={k} ref={slotRef(k)} data-board-item style={style}
                  className={cn("absolute", moving ? "pointer-events-none z-30 opacity-85 drop-shadow-[0_18px_30px_rgba(0,0,0,0.28)]" : "transition-[left,top,width,height] duration-150")}>
                  <span role="presentation" title="Drag to resize" onPointerDown={(e) => { e.stopPropagation(); begin("resize", k, e, store.slots.get(k)); }}
                    className="absolute bottom-[5px] right-[5px] z-10 h-3 w-3 cursor-nwse-resize rounded-br-[5px] border-b-2 border-r-2 border-[var(--st-ink)]/30 hover:border-[var(--st-accent)] print:hidden" />
                </div>
              );
            })}
          </div>
        )}
        <div ref={flowRef} onContextMenu={onContext}
          className={cn(fill && !custom && "lg:h-full", !custom && !fill && "lg:pb-20", custom && (leftEmpty ? "hidden" : "mt-2 border-t border-dashed border-[var(--st-line)] pt-2"))}>
          {children}
        </div>
      </div>
      {menu?.win && store.entries.has(menu.win) && (
        <BoardMenu menu={menu} anchor={boardRef.current ?? flowRef.current} onClose={() => setMenu(null)} label="Window settings">
          <WindowMenu store={store} wkey={menu.win} isOn={isOn} toggle={toggle} onDone={() => setMenu(null)} />
        </BoardMenu>
      )}
      {menu && !menu.win && (
        <BoardMenu menu={menu} anchor={boardRef.current ?? flowRef.current} onClose={() => setMenu(null)}>
          <p className="px-2 pb-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-ink)]/55">{catalog ? "Show on this screen" : "Add to this screen"}</p>
          {catalog?.map((g) => (
            <MenuGroup key={g.label} label={g.label} count={g.items.filter(isOn).length} total={g.items.length}>
              {g.items.map((it) => (
                <MenuCheck key={it.id} checked={isOn(it)} note={it.note} onToggle={() => toggle(it)}>{it.title}</MenuCheck>
              ))}
            </MenuGroup>
          ))}
          {catalog && <p className="px-2 pb-0.5 pt-1 text-[10.5px] text-[var(--st-ink)]/55">Tick as many as you like; untick to remove.</p>}
          {removed.length > 0 && catalog && <div className="my-1 h-px bg-[var(--st-line)]" />}
          {removed.length === 0
            ? !catalog && <p className="max-w-[16rem] px-2 py-1 text-[12px] text-[var(--st-ink)]/70">Nothing removed yet. Use × on a window's title to remove it; it will be listed here.</p>
            : removed.map(([k, e]) => (
              <MenuBtn key={k} onClick={() => { addBack(k, menu.cell); setMenu(null); }}><Plus className="h-3.5 w-3.5 text-[var(--st-accent)]" />{e.title}</MenuBtn>
            ))}
          <div className="my-1 h-px bg-[var(--st-line)]" />
          {!custom && <MenuBtn onClick={() => { const l = store.snapshot?.(); if (l) store.setLayout(l); setMenu(null); }}><LayoutGrid className="h-3.5 w-3.5 text-[var(--st-accent)]" />Arrange windows freely</MenuBtn>}
          {custom && <MenuBtn onClick={() => { closeGaps(); setMenu(null); }}><Rows3 className="h-3.5 w-3.5 text-[var(--st-accent)]" />Close gaps (move windows up)</MenuBtn>}
          <MenuBtn onClick={() => { setMenu(null); store.setSaving(true); }}><BookmarkPlus className="h-3.5 w-3.5 text-[var(--st-accent)]" />Save layout as…</MenuBtn>
          <SavedLayoutsGroup store={store} onDone={() => setMenu(null)} />
          <MenuBtn disabled={!store.layout} onClick={() => { store.reset(); setMenu(null); toast("Layout of this tab restored"); }}><RotateCcw className="h-3.5 w-3.5 text-[var(--st-accent)]" />Restore original layout</MenuBtn>
        </BoardMenu>
      )}
      {store.saving && <SaveLayoutBox store={store} anchor={boardRef.current ?? flowRef.current} />}
    </BoardCtx.Provider>
  );
}

function MenuBtn({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick}
      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] text-[var(--st-ink)] hover:bg-[var(--st-head)] focus:bg-[var(--st-head)] focus:outline-none disabled:pointer-events-none disabled:opacity-40">
      {children}
    </button>
  );
}

/** Which side the parent submenu opened on; nested submenus keep going that way while there is room. */
const MenuSide = createContext<"right" | "left">("right");

/**
 * Catalogue category: hover, click or → opens its submenu (the menu stays open while ticking).
 * Each submenu is placed in screen coordinates next to its own row: on the side it is heading
 * if it fits, otherwise on the other side, so it never covers the menu it came from.
 */
function MenuGroup({ label, count, total, children, icon }: { label: string; count?: number; total?: number; children: ReactNode; icon?: ReactNode }) {
  const want = useContext(MenuSide);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; side: "right" | "left" } | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const sub = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const show = () => { window.clearTimeout(timer.current); setOpen(true); };
  const hide = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(false), 160); };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => {
      const r = row.current?.getBoundingClientRect();
      const el = sub.current;
      if (!r || !el) return;
      const w = el.offsetWidth, h = el.offsetHeight, gap = 4, m = 8;
      const vw = window.innerWidth, vh = window.innerHeight;
      const fitsR = r.right + gap + w <= vw - m;
      const fitsL = r.left - gap - w >= m;
      const side = want === "right" ? (fitsR || !fitsL && vw - r.right >= r.left ? "right" : "left") : (fitsL || !fitsR && r.left > vw - r.right ? "left" : "right");
      const left = side === "right" ? Math.min(r.right + gap, vw - m - w) : Math.max(m, r.left - gap - w);
      const top = Math.max(m, Math.min(r.top - 5, vh - m - h));
      setPos((p) => (p && p.left === left && p.top === top && p.side === side ? p : { left, top, side }));
    };
    place();
    window.addEventListener("scroll", place, true);
    return () => window.removeEventListener("scroll", place, true);
  }, [open, want]);
  return (
    <div ref={row} className="relative" onPointerEnter={show} onPointerLeave={hide}
      onKeyDown={(e) => { if (e.key === "ArrowRight") { show(); requestAnimationFrame(() => sub.current?.querySelector<HTMLButtonElement>("button")?.focus()); } if (e.key === "ArrowLeft" && open) { e.stopPropagation(); setOpen(false); row.current?.querySelector<HTMLButtonElement>("button")?.focus(); } }}>
      <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? setOpen(false) : show())}
        className={cn("flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[13px] text-[var(--st-ink)] hover:bg-[var(--st-head)] focus:bg-[var(--st-head)] focus:outline-none", open && "bg-[var(--st-head)]")}>
        {icon}
        <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
        {total != null && <span className={cn("shrink-0 rounded-full px-1.5 text-[10.5px] font-bold tabular-nums", count ? "bg-[var(--st-accent)]/15 text-[var(--st-accent)]" : "text-[var(--st-ink)]/45")}>{count}/{total}</span>}
        <ChevronRight className={cn("h-3.5 w-3.5 shrink-0 opacity-60", (pos?.side ?? want) === "left" && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <MenuSide.Provider value={pos?.side ?? want}>
          <div ref={sub} role="menu" aria-label={label} data-side={pos?.side ?? want}
            style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}
            className="fixed z-[81] max-h-[min(70vh,34rem)] min-w-[16rem] overflow-auto rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] p-1 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] [scrollbar-width:thin]">
            <p className="px-2 pb-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-ink)]/55">{label}</p>
            {children}
          </div>
        </MenuSide.Provider>
      )}
    </div>
  );
}

function MenuCheck({ checked, onToggle, note, children }: { checked: boolean; onToggle: () => void; note?: string; children: ReactNode }) {
  return (
    <button type="button" role="menuitemcheckbox" aria-checked={checked} onClick={onToggle} title={note}
      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-[12.5px] text-[var(--st-ink)] hover:bg-[var(--st-head)] focus:bg-[var(--st-head)] focus:outline-none">
      <span aria-hidden className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border transition-colors", checked ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-white" : "border-[var(--st-ink)]/35 bg-[var(--st-pane)]")}>
        {checked && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

/** Right-click menu, rendered in the program window (outside the zoomed workspace) so it sits at the pointer. */
function BoardMenu({ menu, anchor, onClose, children, label = "Arrange this screen" }: { menu: MenuState; anchor: HTMLElement | null; onClose: () => void; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: menu.x, top: menu.y });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ left: Math.min(menu.x, window.innerWidth - r.width - 8), top: Math.min(menu.y, window.innerHeight - r.height - 8) });
    el.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [menu]);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", onClose);
    return () => { window.removeEventListener("pointerdown", down, true); window.removeEventListener("keydown", key); window.removeEventListener("resize", onClose); };
  }, [onClose]);
  const host = anchor?.closest<HTMLElement>("[data-shell]") ?? document.body;
  return createPortal(
    <div ref={ref} role="menu" aria-label={label} style={pos}
      className="fixed z-[80] min-w-[15rem] rounded-md border border-[var(--st-line)] bg-[var(--st-pane)] p-1 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)]">
      {children}
    </div>,
    host,
  );
}

const INK_SWATCHES = ["#5A1420", "#073628", "#1F1F1F", "#7A4E00", "#575279", "#FFF9F0", "#EBCF8E", "#8EEAD3"];
const BG_SWATCHES = ["#FFFDF8", "#FFF6E5", "#F4EAD3", "#EAF3EE", "#F6ECEE", "#0A2219", "#121219", "#2A0B12"];

function Swatches({ label, value, options, onPick }: { label: string; value?: string; options: string[]; onPick: (c: string | undefined) => void }) {
  return (
    <div className="px-2 py-1">
      <p className="mb-1 flex items-center text-[11px] font-semibold text-[var(--st-ink)]/70">{label}{value && <span className="ml-auto font-mono text-[10px] uppercase opacity-70">{value}</span>}</p>
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label={label}>
        <button type="button" onClick={() => onPick(undefined)} title="Theme default" aria-label={`${label}: theme default`} aria-pressed={!value}
          className={cn("relative h-5 w-5 overflow-hidden rounded-full border border-[var(--st-ink)]/30 bg-[var(--st-pane)] transition hover:scale-110", !value && "ring-2 ring-[var(--st-accent)] ring-offset-1 ring-offset-[var(--st-pane)]")}>
          <span aria-hidden className="absolute left-1/2 top-[-2px] h-6 w-px -translate-x-1/2 rotate-45 bg-[#B3261E]" />
        </button>
        {options.map((c) => (
          <button key={c} type="button" onClick={() => onPick(c)} title={c} aria-label={`${label} ${c}`} aria-pressed={value?.toLowerCase() === c.toLowerCase()} style={{ background: c }}
            className={cn("h-5 w-5 rounded-full border border-black/15 transition hover:scale-110", value?.toLowerCase() === c.toLowerCase() && "ring-2 ring-[var(--st-accent)] ring-offset-1 ring-offset-[var(--st-pane)]")} />
        ))}
        <label title="Pick any colour" className="relative grid h-5 w-5 cursor-pointer place-items-center rounded-full border border-dashed border-[var(--st-ink)]/40 text-[var(--st-ink)]/70 hover:border-[var(--st-accent)]">
          <Plus className="h-3 w-3" aria-hidden />
          <input type="color" value={value ?? "#888888"} onChange={(e) => onPick(e.target.value)} aria-label={`${label}: pick any colour`} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      </div>
    </div>
  );
}

/** Right-click on a window's title or chart: replace it, add others, change its colours or remove it. */
function WindowMenu({ store, wkey, isOn, toggle, onDone }: { store: BoardStore; wkey: string; isOn: (it: CatalogItem) => boolean; toggle: (it: CatalogItem) => void; onDone: () => void }) {
  const title = store.entries.get(wkey)?.title ?? "Window";
  const look = store.styles[wkey];
  const catalog = store.catalog;
  const usable = (it: CatalogItem) => !it.builtin || store.entries.has(it.builtin);
  const mine = (it: CatalogItem) => (it.builtin ?? extraKey(it.id)) === wkey;
  return (
    <div className="w-[17.5rem]">
      <p className="truncate px-2 pb-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-ink)]/55" title={title}>{title}</p>
      {catalog && (
        <>
          <MenuGroup label="Replace with" icon={<Replace className="h-3.5 w-3.5 shrink-0 text-[var(--st-accent)]" aria-hidden />}>
            {catalog.map((g) => (
              <MenuGroup key={g.label} label={g.label}>
                {g.items.map((it) => (
                  <MenuBtn key={it.id} disabled={!usable(it) || mine(it)} onClick={() => { store.replace(wkey, it); onDone(); toast(`Replaced with “${it.title}”`); }}>
                    <span className="min-w-0 flex-1 truncate">{it.title}</span>
                    {mine(it) ? <span className="text-[10px] font-bold opacity-60">THIS</span> : isOn(it) && <span className="text-[10px] font-bold text-[var(--st-accent)]" title="Already on screen: the two swap places">SWAP</span>}
                  </MenuBtn>
                ))}
              </MenuGroup>
            ))}
          </MenuGroup>
          <MenuGroup label="Add windows" icon={<Plus className="h-3.5 w-3.5 shrink-0 text-[var(--st-accent)]" aria-hidden />}>
            {catalog.map((g) => (
              <MenuGroup key={g.label} label={g.label} count={g.items.filter(isOn).length} total={g.items.length}>
                {g.items.map((it) => <MenuCheck key={it.id} checked={isOn(it)} note={it.note} onToggle={() => toggle(it)}>{it.title}</MenuCheck>)}
              </MenuGroup>
            ))}
          </MenuGroup>
          <div className="my-1 h-px bg-[var(--st-line)]" />
        </>
      )}
      <p className="flex items-center gap-1.5 px-2 pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--st-ink)]/55"><Palette className="h-3 w-3" aria-hidden />Window colours</p>
      <Swatches label="Font colour" value={look?.ink} options={INK_SWATCHES} onPick={(c) => store.setStyle(wkey, { ink: c })} />
      <Swatches label="Background colour" value={look?.bg} options={BG_SWATCHES} onPick={(c) => store.setStyle(wkey, { bg: c })} />
      <MenuBtn disabled={!look} onClick={() => store.setStyle(wkey, null)}><RotateCcw className="h-3.5 w-3.5 text-[var(--st-accent)]" />Reset colours</MenuBtn>
      <div className="my-1 h-px bg-[var(--st-line)]" />
      <MenuBtn onClick={() => { onDone(); store.close(wkey); }}><X className="h-3.5 w-3.5 text-[#B3261E]" />Remove this window</MenuBtn>
    </div>
  );
}

/** "My layouts" submenu: open or delete a saved arrangement. */
function SavedLayoutsGroup({ store, onDone }: { store: BoardStore; onDone: () => void }) {
  const list = store.savedLayouts();
  return (
    <MenuGroup label="My layouts" count={list.length} total={list.length || undefined} icon={<Bookmark className="h-3.5 w-3.5 shrink-0 text-[var(--st-accent)]" aria-hidden />}>
      {list.length === 0 && <p className="max-w-[15rem] px-2 py-1 text-[12px] text-[var(--st-ink)]/65">No saved layouts yet. Arrange the windows, then choose Save layout as…</p>}
      {list.map((l) => (
        <div key={l.name} className="flex items-center gap-0.5">
          <MenuBtn onClick={() => { store.loadSaved(l.name); onDone(); }}>
            <span className="min-w-0 flex-1 truncate">{l.name}</span>
            <span className="shrink-0 text-[10.5px] opacity-55">{new Date(l.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
          </MenuBtn>
          <button type="button" onClick={() => store.deleteSaved(l.name)} aria-label={`Delete layout ${l.name}`} title="Delete this layout"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-sm text-[var(--st-ink)]/50 hover:bg-[var(--st-head)] hover:text-[#B3261E]"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      ))}
    </MenuGroup>
  );
}

/** Small "Save layout as" box in the program window. */
export function SaveLayoutBox({ store, anchor }: { store: BoardStore; anchor: HTMLElement | null }) {
  const existing = store.savedLayouts();
  const [name, setName] = useState(() => `My layout ${existing.length + 1}`);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.select(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") store.setSaving(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [store]);
  const n = name.trim();
  const clash = existing.some((l) => l.name.toLowerCase() === n.toLowerCase());
  const submit = () => { if (n && store.saveAs(n.slice(0, 40))) store.setSaving(false); };
  const host = anchor?.closest<HTMLElement>("[data-shell]") ?? document.querySelector<HTMLElement>("[data-shell]") ?? document.body;
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/35 p-4 backdrop-blur-[2px]" onPointerDown={(e) => { if (e.target === e.currentTarget) store.setSaving(false); }}>
      <form role="dialog" aria-modal="true" aria-labelledby="save-layout-h" onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="w-full max-w-sm overflow-hidden rounded-lg border border-[var(--st-line)] bg-[var(--st-pane)] text-[var(--st-ink)] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.6)]">
        <div className="flex items-center gap-2 bg-[var(--st-title)] px-3 py-2 text-[var(--st-title-ink)]">
          <BookmarkPlus className="h-4 w-4" aria-hidden /><h2 id="save-layout-h" className="text-[13px] font-semibold tracking-wide">Save layout</h2>
        </div>
        <div className="space-y-2 p-3">
          <p className="text-[12.5px] opacity-75">Keeps this tab's windows, sizes and window colours. Open it again from Layout › My layouts.</p>
          <input ref={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Layout name"
            className="w-full rounded border border-[var(--st-line)] bg-[var(--st-canvas)] px-2.5 py-1.5 text-[13px] text-[var(--st-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--st-accent)]/50" />
          {clash && <p className="text-[11.5px] font-semibold text-[var(--st-accent)]">A layout with this name exists; saving replaces it.</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--st-line)] bg-[var(--st-head)] px-3 py-2">
          <button type="button" onClick={() => store.setSaving(false)} className="rounded px-3 py-1 text-[12.5px] font-semibold hover:bg-[var(--st-canvas)]">Cancel</button>
          <button type="submit" disabled={!n} className="rounded bg-[var(--st-accent)] px-3 py-1 text-[12.5px] font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-40">Save</button>
        </div>
      </form>
    </div>,
    host,
  );
}
