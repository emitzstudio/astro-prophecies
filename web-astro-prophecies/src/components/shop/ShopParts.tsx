import { useId, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Info, Sparkles, ShieldCheck, Building2, Wrench, Package, CheckCircle2, Mail } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCart, type CartLine } from "@/lib/cart";
import { PRODUCT_BY_SLUG, productImage, tierPrice, inr, ORDER_EMAIL, type Product, type Market } from "@/data/shop";
import { useLocalState } from "@/lib/storage";

const VELVET = "bg-[radial-gradient(120%_90%_at_50%_30%,#16704F,#0B4A36_55%,#062A1F)]";

/** Faceted gemstone drawn in the stone's colour. */
export function GemArt({ color, shade, className }: { color: string; shade: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const outer = [[50, 14], [74, 22], [86, 44], [80, 70], [60, 86], [40, 86], [20, 70], [14, 44], [26, 22]];
  const table = [[50, 30], [64, 35], [70, 47], [66, 62], [56, 70], [44, 70], [34, 62], [30, 47], [36, 35]];
  const pts = (a: number[][]) => a.map((p) => p.join(",")).join(" ");
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id={`g${id}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="25%" stopColor={color} />
          <stop offset="100%" stopColor={shade} />
        </radialGradient>
        <filter id={`s${id}`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.45" /></filter>
      </defs>
      <polygon points={pts(outer)} fill={`url(#g${id})`} filter={`url(#s${id})`} />
      {outer.map((p, i) => <line key={i} x1={p[0]} y1={p[1]} x2={table[i][0]} y2={table[i][1]} stroke="#fff" strokeOpacity="0.35" strokeWidth="0.6" />)}
      {outer.map((p, i) => { const n = table[(i + 1) % 9]; return <line key={`b${i}`} x1={p[0]} y1={p[1]} x2={n[0]} y2={n[1]} stroke="#000" strokeOpacity="0.18" strokeWidth="0.6" />; })}
      <polygon points={pts(table)} fill={color} fillOpacity="0.55" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.7" />
      <polygon points="40,36 52,33 46,46" fill="#fff" fillOpacity="0.55" />
    </svg>
  );
}

/** Rudraksha bead with visible mukhi grooves. */
export function BeadArt({ mukhi, className }: { mukhi: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const visible = Math.max(2, Math.ceil(mukhi / 2) + 1);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id={`b${id}`} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#C98A54" />
          <stop offset="55%" stopColor="#7A4320" />
          <stop offset="100%" stopColor="#3A1D0B" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="54" rx="34" ry="32" fill="#000" opacity="0.25" />
      <circle cx="50" cy="50" r="34" fill={`url(#b${id})`} />
      {Array.from({ length: visible }, (_, i) => {
        const t = (i + 0.5) / visible; // 0..1 across the visible face
        const x = 50 + Math.cos(Math.PI * (1 - t)) * 30;
        return <path key={i} d={`M 50 17 Q ${x * 2 - 50} 50 50 83`} fill="none" stroke="#2A1206" strokeOpacity="0.75" strokeWidth="1.6" />;
      })}
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i * 137.5 * Math.PI) / 180, r = 8 + ((i * 7) % 22);
        return <circle key={`d${i}`} cx={50 + Math.cos(a) * r} cy={50 + Math.sin(a) * r} r="1.1" fill="#E3B07C" fillOpacity="0.35" />;
      })}
      <circle cx="50" cy="17" r="2.6" fill="#2A1206" />
      <ellipse cx="40" cy="34" rx="9" ry="5" fill="#fff" opacity="0.18" transform="rotate(-30 40 34)" />
    </svg>
  );
}

export function ProductVisual({ product, className, big }: { product: Product; className?: string; big?: boolean }) {
  const v = product.visual;
  if (v.kind === "image") {
    return <img src={productImage(product)} alt="" loading="lazy" className={cn("h-full w-full object-cover", className)} />;
  }
  return (
    <div className={cn("flex h-full w-full items-center justify-center", VELVET, className)}>
      {v.kind === "gem" ? <GemArt color={v.color} shade={v.shade} className={big ? "h-3/5 w-3/5" : "h-2/3 w-2/3"} /> : <BeadArt mukhi={v.mukhi} className={big ? "h-3/5 w-3/5" : "h-2/3 w-2/3"} />}
    </div>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const b2b = p.market === "b2b";
  return (
    <Link to={`/${b2b ? "business" : "shop"}/p/${p.slug}`} className="group card-cream flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_40px_-24px_hsl(163_78%_8%/0.55)]">
      <div className="relative aspect-[4/3] overflow-hidden">
        <ProductVisual product={p} className="transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {p.labReport && <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-teal-deep"><ShieldCheck className="h-3 w-3" aria-hidden /> Lab report</span>}
          {p.energise && <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-plum"><Sparkles className="h-3 w-3" aria-hidden /> Energisation</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-xl font-semibold leading-tight text-plum group-hover:text-magenta">{p.name}</h3>
        <p className="mt-1 text-sm text-plum/65">{p.short}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span>
            <span className="text-xs text-plum/55">{b2b ? "from " : ""}</span>
            <span className="font-semibold text-plum">{inr(b2b && p.tiers ? p.tiers[p.tiers.length - 1].price : p.price)}</span>
            <span className="text-xs text-plum/55"> {p.unit}</span>
          </span>
          {b2b && <span className="rounded-full bg-cosmic/10 px-2 py-0.5 text-[11px] font-semibold text-cosmic">MOQ {p.moq}</span>}
        </div>
      </div>
    </Link>
  );
}

export function QtyStepper({ value, onChange, min = 1, step = 1, label = "Quantity" }: { value: number; onChange: (n: number) => void; min?: number; step?: number; label?: string }) {
  return (
    <div className="inline-flex items-center rounded-full border border-gold/50 bg-white" role="group" aria-label={label}>
      <button type="button" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className="flex h-10 w-10 items-center justify-center rounded-full text-plum hover:bg-cream disabled:opacity-35"><Minus className="h-4 w-4" /></button>
      <input aria-label={label} inputMode="numeric" value={value} onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, ""), 10); onChange(Number.isFinite(n) ? n : min); }}
        onBlur={() => { if (value < min) onChange(min); else if (step > 1 && (value - min) % step) onChange(min + Math.ceil((value - min) / step) * step); }}
        className="w-16 bg-transparent text-center font-semibold text-plum outline-none" />
      <button type="button" aria-label="Increase" onClick={() => onChange(value + step)} className="flex h-10 w-10 items-center justify-center rounded-full text-plum hover:bg-cream"><Plus className="h-4 w-4" /></button>
    </div>
  );
}

/** Unit price for a cart line; B2B catalogue lines follow the tier for the current quantity. */
export function linePrice(l: CartLine) {
  if (l.sample) return 0;
  const p = l.slug ? PRODUCT_BY_SLUG[l.slug] : undefined;
  if (p && p.market === "b2b") return tierPrice(p, l.qty);
  return l.unitPrice;
}

export function PlaceholderNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-plum/80", className)}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
      <span>Launch catalogue: items and prices shown are indicative placeholders. Orders are saved on this device and confirmed by our team before any payment is taken.</span>
    </p>
  );
}

/** Sub-navigation shared by the Shop and Business sections. */
export function ShopBar({ market }: { market: Market }) {
  const lines = useCart(market);
  const count = lines.reduce((a, l) => a + (market === "b2b" ? 1 : l.qty), 0);
  const links: [string, string, typeof ShoppingBag][] = market === "b2c"
    ? [["/shop", "Shop home", ShoppingBag], ["/shop/tools/gemstone", "Gem finder", Wrench], ["/shop/tools/rudraksha", "Rudraksha", Wrench], ["/shop/alignment", "Deity & planet", Wrench], ["/shop/certification", "Authenticity", ShieldCheck], ["/shop/orders", "Orders", Package], ["/business", "For business", Building2]]
    : [["/business", "Business home", Building2], ["/business/retailers", "Retailer tiers", Wrench], ["/business/yantra", "Custom yantras", Wrench], ["/business/partner/astrologers", "Astrologer partners", Wrench], ["/business/ashrams", "Ashram accounts", Wrench], ["/shop/orders", "Quotes", Package], ["/shop", "Retail shop", ShoppingBag]];
  return (
    <div className="sticky top-[var(--nav-h)] z-20 border-b border-gold/30 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1320px] items-center gap-2 px-4 py-2 sm:px-8 lg:px-12">
        <nav aria-label={market === "b2c" ? "Shop" : "Business"} className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition-colors", isActive ? "bg-plum text-cream" : "text-plum/75 hover:bg-plum/10 hover:text-plum")}>{label}</NavLink>
          ))}
        </nav>
        <Link to={`/shop/cart${market === "b2b" ? "?m=b2b" : ""}`} className="relative inline-flex shrink-0 items-center gap-2 rounded-full bg-cosmic px-3.5 py-2 text-sm font-semibold text-cream shadow-md transition-transform hover:-translate-y-0.5" aria-label={`${market === "b2b" ? "Quote basket" : "Cart"}, ${count} item${count === 1 ? "" : "s"}`}>
          <ShoppingBag className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">{market === "b2b" ? "Quote basket" : "Cart"}</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-soft px-1 text-xs text-cosmic-deep">{count}</span>
        </Link>
      </div>
    </div>
  );
}

export interface FieldDef { name: string; label: string; type?: "text" | "email" | "tel" | "textarea" | "select" | "number" | "url"; options?: string[]; required?: boolean; placeholder?: string; full?: boolean; hint?: string }

export interface Application { id: string; kind: string; createdAt: string; values: Record<string, string> }

/** Generic local application / enquiry form: validates, saves to this device and (if configured) opens an email draft. */
export function ApplicationForm({ kind, fields, submitLabel = "Submit application", onDone, extra }: { kind: string; fields: FieldDef[]; submitLabel?: string; onDone?: (a: Application) => void; extra?: ReactNode }) {
  const [apps, setApps] = useLocalState<Application[]>("ap.applications.v1", []);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<Application | null>(null);
  const set = (k: string, v: string) => { setValues((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    for (const f of fields) {
      const v = (values[f.name] ?? "").trim();
      if (f.required && !v) err[f.name] = "Required";
      else if (v && f.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) err[f.name] = "Enter a valid email";
      else if (v && f.type === "tel" && v.replace(/\D/g, "").length < 8) err[f.name] = "Enter a valid phone number";
      else if (v && f.name === "gstin" && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/i.test(v)) err[f.name] = "GSTIN should be 15 characters, e.g. 27ABCDE1234F1Z5";
    }
    setErrors(err);
    if (Object.values(err).some(Boolean)) { toast.error("Please check the highlighted fields"); return; }
    const a: Application = { id: `${kind.slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`, kind, createdAt: new Date().toISOString(), values };
    setApps([a, ...apps]);
    setSent(a);
    onDone?.(a);
    toast.success("Saved — reference " + a.id);
  };
  if (sent) {
    const body = encodeURIComponent(`${kind} — ${sent.id}\n\n` + fields.map((f) => `${f.label}: ${sent.values[f.name] ?? ""}`).join("\n"));
    return (
      <div className="card-cream p-6 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-teal" aria-hidden />
        <h3 className="mt-3 font-display text-2xl font-semibold text-plum">Thank you — we have your details</h3>
        <p className="mt-1 text-plum/75">Reference <strong>{sent.id}</strong>. It is saved on this device; our team will contact you to verify and confirm.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {ORDER_EMAIL && <a className="btn-saffron" href={`mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(kind + " " + sent.id)}&body=${body}`}><Mail className="h-4 w-4" /> Email a copy to us</a>}
          <button type="button" className="btn-outline-plum" onClick={() => window.print()}>Print / save as PDF</button>
          <button type="button" className="btn-outline-plum" onClick={() => { setSent(null); setValues({}); }}>Submit another</button>
        </div>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="card-cream grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
      {fields.map((f) => {
        const idf = `f-${kind}-${f.name}`.replace(/\s+/g, "-");
        const common = { id: idf, value: values[f.name] ?? "", "aria-invalid": !!errors[f.name], "aria-describedby": errors[f.name] ? `${idf}-e` : undefined, className: cn("field mt-1", errors[f.name] && "border-destructive") };
        return (
          <div key={f.name} className={cn(f.full || f.type === "textarea" ? "sm:col-span-2" : "")}>
            <label htmlFor={idf} className="text-sm font-semibold text-plum">{f.label}{f.required && <span className="text-saffron-deep"> *</span>}</label>
            {f.type === "textarea" ? <textarea {...common} rows={4} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />
              : f.type === "select" ? (
                <select {...common} onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">Choose…</option>
                  {f.options?.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : <input {...common} type={f.type ?? "text"} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />}
            {f.hint && !errors[f.name] && <p className="mt-1 text-xs text-plum/55">{f.hint}</p>}
            {errors[f.name] && <p id={`${idf}-e`} className="mt-1 text-xs font-semibold text-destructive">{errors[f.name]}</p>}
          </div>
        );
      })}
      {extra && <div className="sm:col-span-2">{extra}</div>}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" className="btn-saffron">{submitLabel}</button>
        <span className="text-xs text-plum/60">Saved only on this device until our team contacts you.</span>
      </div>
    </form>
  );
}

/** Small icon + text bullet list. */
export function Checks({ items, light }: { items: string[]; light?: boolean }) {
  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {items.map((t) => (
        <li key={t} className={cn("flex gap-2.5 text-[15px]", light ? "text-cream/90" : "text-plum/85")}><CheckCircle2 className={cn("mt-0.5 h-5 w-5 shrink-0", light ? "text-gold-soft" : "text-teal")} aria-hidden /> {t}</li>
      ))}
    </ul>
  );
}
