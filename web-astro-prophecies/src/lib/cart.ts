// Local-only cart, quote basket and order history (no server). Shared via useSyncExternalStore.
import { useSyncExternalStore } from "react";
import type { Market } from "@/data/shop";

export interface CartLine {
  id: string; // stable key: slug + options
  market: Market;
  slug?: string; // catalogue product (absent for custom items like configured yantras)
  name: string;
  unitPrice: number; // B2B lines recompute from tiers at render time when slug is set
  qty: number;
  unit: string;
  image?: string;
  details: string[]; // chosen options, engraving, energisation…
  sample?: boolean; // B2B sample request
}

export interface Order {
  id: string;
  market: Market;
  createdAt: string;
  lines: CartLine[];
  subtotal: number;
  shipping: number;
  total: number;
  customer: Record<string, string>;
  payment: string;
  status: string;
}

const CART_KEY = "ap.cart.v1";
const ORDER_KEY = "ap.orders.v1";

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}

let cart: CartLine[] = load<CartLine[]>(CART_KEY, []);
let orders: Order[] = load<Order[]>(ORDER_KEY, []);
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_KEY) { cart = load(CART_KEY, []); l(); }
    if (e.key === ORDER_KEY) { orders = load(ORDER_KEY, []); l(); }
  };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
};
const setCart = (next: CartLine[]) => { cart = next; try { localStorage.setItem(CART_KEY, JSON.stringify(next)); } catch { /* ignore */ } emit(); };

export const cartActions = {
  add(line: Omit<CartLine, "id"> & { id?: string }) {
    const id = line.id ?? [line.market, line.slug ?? line.name, ...line.details, line.sample ? "sample" : ""].join("|");
    const existing = cart.find((c) => c.id === id);
    if (existing) setCart(cart.map((c) => (c.id === id ? { ...c, qty: c.qty + line.qty } : c)));
    else setCart([...cart, { ...line, id }]);
  },
  setQty(id: string, qty: number) { setCart(cart.map((c) => (c.id === id ? { ...c, qty: Math.max(1, qty) } : c))); },
  remove(id: string) { setCart(cart.filter((c) => c.id !== id)); },
  clear(market: Market) { setCart(cart.filter((c) => c.market !== market)); },
  placeOrder(o: Omit<Order, "id" | "createdAt" | "status">) {
    const prefix = o.market === "b2b" ? "RFQ" : "AP";
    const id = `${prefix}-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const order: Order = { ...o, id, createdAt: new Date().toISOString(), status: o.market === "b2b" ? "Quote requested — awaiting confirmation" : "Received — awaiting confirmation" };
    orders = [order, ...orders];
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(orders)); } catch { /* ignore */ }
    this.clear(o.market);
    return order;
  },
  removeOrder(id: string) {
    orders = orders.filter((o) => o.id !== id);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(orders)); } catch { /* ignore */ }
    emit();
  },
};

export function useCart(market?: Market) {
  const all = useSyncExternalStore(subscribe, () => cart, () => cart);
  return market ? all.filter((c) => c.market === market) : all;
}
export function useOrders() {
  return useSyncExternalStore(subscribe, () => orders, () => orders);
}
