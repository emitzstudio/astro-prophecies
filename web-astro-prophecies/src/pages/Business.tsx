import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Boxes, BadgePercent, FlaskConical, FileText, Truck, Users, Landmark, Store, Ruler, PackageCheck, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { ShopBar, ApplicationForm, PlaceholderNote, QtyStepper, Checks, type FieldDef } from "@/components/shop/ShopParts";
import { Segmented } from "@/components/tarot/TarotParts";
import { CATEGORIES, PRODUCTS, PRODUCT_BY_SLUG, tierPrice, inr } from "@/data/shop";
import { cartActions } from "@/lib/cart";
import { cn } from "@/lib/utils";

const BIZ_FIELDS: FieldDef[] = [
  { name: "company", label: "Business / organisation name", required: true, full: true },
  { name: "name", label: "Contact person", required: true },
  { name: "phone", label: "Mobile", type: "tel", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "city", label: "City & state", required: true },
  { name: "gstin", label: "GSTIN (optional)", hint: "Needed for GST invoices and input credit" },
];

// ───────────────────────── Business home ─────────────────────────
export function BusinessHome() {
  const cats = CATEGORIES.filter((c) => c.market === "b2b");
  const programmes: [string, string, string, typeof Users][] = [
    ["/business/partner/astrologers", "Astrologer Supply Partnership", "Certified stones, rudraksha and yantras for your clients, at partner prices.", Users],
    ["/business/retailers", "Retailer Bulk Discount Portal", "Volume tiers, a live quote builder and retail-ready packing.", Store],
    ["/business/ashrams", "Ashram & Spiritual Centre Accounts", "Monthly samagri, lamps and vessels on a simple account.", Landmark],
    ["/business/yantra", "Custom Yantra Manufacturing", "Choose type, metal, size and engraving — see the price instantly.", Ruler],
  ];
  return (
    <PageShell title="Business (B2B)">
      <ShopBar market="b2b" />
      <section className="relative overflow-hidden">
        <img loading="lazy" decoding="async" src="/shop/b2b_samagri.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#04150F] via-[#04150F]/85 to-[#04150F]/30" />
        <Container className="relative py-14 text-cream sm:py-20">
          <p className="eyebrow text-gold-soft">Astro Prophecies for Business</p>
          <h1 className="mt-3 max-w-2xl font-display text-5xl font-semibold leading-[1.02] sm:text-6xl">Supply for temples, retailers & astrologers</h1>
          <p className="mt-4 max-w-xl text-lg text-cream/80">Wholesale gemstones, rudraksha, samagri and temple ware — with MOQ, tiered pricing, samples and GST invoicing.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#supply" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#F3DE9E] to-[#C9A24B] px-6 py-3 font-semibold text-cosmic-deep">Browse supply <ArrowRight className="h-4 w-4" /></a>
            <Link to="/business/yantra" className="btn-outline-gold">Configure a custom yantra</Link>
          </div>
        </Container>
      </section>

      <Container className="py-6"><PlaceholderNote /></Container>

      <section id="supply" className="scroll-mt-28 py-6">
        <Container>
          <SectionTitle title="Supply categories" sub="Every product shows its MOQ, price tiers and lead time." />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cats.map((c) => (
              <li key={c.id}>
                <Link to={`/business/c/${c.id}`} className="group card-cream flex h-full overflow-hidden transition-all hover:-translate-y-1">
                  <img src={c.image} alt="" loading="lazy" className="h-auto w-32 shrink-0 object-cover transition-transform duration-500 group-hover:scale-105 sm:w-36" />
                  <span className="flex flex-col p-4">
                    <span className="font-display text-xl font-semibold leading-tight text-plum group-hover:text-magenta">{c.name}</span>
                    <span className="mt-1 text-sm text-plum/65">{c.blurb}</span>
                    <span className="mt-auto pt-2 text-xs font-semibold text-cosmic">{PRODUCTS.filter((p) => p.cat === c.id).length} products · {c.sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="band-cosmic mt-8 py-12">
        <Container>
          <SectionTitle light title="Commercial programmes" sub="Apply once; we verify your business and set up your account." />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {programmes.map(([to, t, d, I]) => (
              <Link key={to} to={to} className="group flex flex-col rounded-[14px] border border-gold/30 bg-white/[0.06] p-5 transition-colors hover:border-gold hover:bg-white/10">
                <I className="h-8 w-8 text-gold-soft" strokeWidth={1.4} aria-hidden />
                <span className="mt-3 font-display text-2xl font-semibold leading-tight text-cream">{t}</span>
                <span className="mt-1 text-sm text-cream/70">{d}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-gold-soft">Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <SectionTitle title="How bulk ordering works" />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {([[Boxes, "Build a basket", "Add products at or above MOQ. Tier prices apply automatically."], [FlaskConical, "Ask for samples", "Most lines offer a paid sample before you commit."], [FileText, "Get a proforma", "We confirm stock, GST and freight in a proforma invoice."], [BadgePercent, "Agree terms", "Advance, part-advance or credit for approved accounts."], [Truck, "Dispatch", "Packed, counted and tracked to your door or temple."]] as [typeof Boxes, string, string][]).map(([I, t, d], i) => (
              <li key={t} className="card-cream relative p-5">
                <span className="absolute right-4 top-3 font-display text-3xl font-semibold text-gold/30">{i + 1}</span>
                <I className="h-7 w-7 text-cosmic" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-2 font-display text-xl font-semibold text-plum">{t}</h3>
                <p className="text-sm text-plum/70">{d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </PageShell>
  );
}

// ───────────────────────── Astrologer Supply Partnership ─────────────────────────
export function AstrologerPartner() {
  return (
    <PageShell title="Astrologer Supply Partnership">
      <ShopBar market="b2b" />
      <PageHeader title="Astrologer Supply Partnership" subtitle="For practising astrologers who recommend remedies: source lab-reported stones, verified rudraksha and yantras at partner prices — with no commission-driven selling." crumbs={[{ label: "Business", to: "/business" }]} side={["Verified", "Partner pricing", "Ethical"]} />
      <Container className="grid gap-8 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-6">
          <section className="card-cream p-6">
            <h2 className="font-display text-2xl font-semibold text-plum">What partners get</h2>
            <div className="mt-3"><Checks items={["Partner price list on gemstones, rudraksha and yantras", "Drop-ship to your client in plain packaging", "Lab report with every stone", "Free energisation on request", "Sample kit for your consulting room", "Monthly GST invoice"]} /></div>
          </section>
          <section className="band-cosmic rounded-[14px] p-6">
            <h2 className="font-display text-2xl font-semibold text-cream">Our partner code</h2>
            <div className="mt-3"><Checks light items={["Free remedies are recommended first", "No fear-based selling or ‘urgent’ stones", "Blue Sapphire / shadow-planet stones only after a trial", "No guaranteed-outcome claims to clients"]} /></div>
          </section>
          <p className="text-sm text-plum/70">Want to consult with clients on Astro Prophecies instead? <Link to="/astrologers/enroll" className="font-semibold underline">Enroll as an astrologer</Link>.</p>
        </div>
        <ApplicationForm kind="Astrologer supply partnership" submitLabel="Apply for partnership" fields={[
          ...BIZ_FIELDS,
          { name: "practice", label: "Tradition(s) you practise", type: "select", options: ["Vedic / Parashari", "KP", "Nadi", "Western", "Lal Kitab", "Multiple"], required: true },
          { name: "years", label: "Years in practice", type: "number", required: true },
          { name: "volume", label: "Approx. remedies recommended per month", type: "select", options: ["Under 10", "10–30", "30–100", "100+"], required: true },
          { name: "site", label: "Website or social profile", type: "url" },
          { name: "notes", label: "Anything else we should know", type: "textarea" },
        ]} />
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Retailer Bulk Discount Portal ─────────────────────────
const RETAIL_TIERS = [
  { name: "Starter", spend: "Up to ₹50,000 / quarter", off: "Catalogue tier prices", perks: "Standard MOQ" },
  { name: "Silver", spend: "₹50,000 – ₹2,00,000", off: "+5% on tier prices", perks: "Mixed-SKU MOQ, free samples" },
  { name: "Gold", spend: "₹2,00,000 – ₹5,00,000", off: "+8% on tier prices", perks: "Retail tags & display trays" },
  { name: "Platinum", spend: "Above ₹5,00,000", off: "+12% on tier prices", perks: "Credit terms, priority dispatch" },
];

export function Retailers() {
  const items = PRODUCTS.filter((p) => p.market === "b2b");
  const [slug, setSlug] = useState(items[0].slug);
  const p = PRODUCT_BY_SLUG[slug];
  const [qty, setQty] = useState(p.moq ?? 1);
  const pick = (s: string) => { setSlug(s); setQty(PRODUCT_BY_SLUG[s].moq ?? 1); };
  const unit = tierPrice(p, qty);
  const next = p.tiers?.find((t) => t.min > qty);
  return (
    <PageShell title="Retailer Bulk Discount Portal">
      <ShopBar market="b2b" />
      <PageHeader title="Retailer Bulk Discount Portal" subtitle="Indicative account tiers on top of per-product volume pricing, and a quick quote builder for any supply line." crumbs={[{ label: "Business", to: "/business" }]} side={["Tiers", "Quote", "Retail-ready"]} />
      <Container className="space-y-10 pb-14">
        <section>
          <SectionTitle title="Account tiers" sub="Based on the previous quarter's confirmed orders. Indicative — confirmed when your account is approved." />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {RETAIL_TIERS.map((t, i) => (
              <div key={t.name} className={cn("rounded-[14px] p-5 text-cream", ["bg-gradient-to-br from-[#2B5A4C] to-[#163A30]", "bg-gradient-to-br from-[#7C8A92] to-[#46525A]", "bg-gradient-to-br from-[#B8902E] to-[#6E5210]", "bg-gradient-to-br from-[#3B4B63] to-[#1A2232]"][i])}>
                <p className="eyebrow text-cream/70">{t.spend}</p>
                <h3 className="mt-1 font-display text-3xl font-semibold">{t.name}</h3>
                <p className="mt-2 font-semibold">{t.off}</p>
                <p className="text-sm text-cream/75">{t.perks}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="card-cream grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-plum">Quick quote builder</h2>
            <div>
              <label htmlFor="rq-p" className="text-sm font-semibold text-plum">Product</label>
              <select id="rq-p" value={slug} onChange={(e) => pick(e.target.value)} className="field mt-1">
                {CATEGORIES.filter((c) => c.market === "b2b").map((c) => (
                  <optgroup key={c.id} label={c.name}>{items.filter((x) => x.cat === c.id).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</optgroup>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <QtyStepper value={qty} onChange={setQty} min={p.moq ?? 1} step={p.step ?? 1} />
              <span className="text-sm text-plum/65">{p.unit} · MOQ {p.moq} · steps of {p.step} · lead {p.lead}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {p.tiers?.map((t) => <button key={t.min} type="button" onClick={() => setQty(t.min)} className={cn("rounded-full border px-3 py-1 text-sm", unit === t.price && qty >= t.min ? "border-plum bg-plum text-cream" : "border-gold/50 text-plum")}>{t.min.toLocaleString("en-IN")}+ → {inr(t.price)}</button>)}
            </div>
          </div>
          <div className="rounded-xl bg-cosmic-deep p-5 text-cream" aria-live="polite">
            <p className="text-sm text-cream/70">Unit price</p>
            <p className="font-display text-4xl font-semibold">{inr(unit)}</p>
            <p className="mt-2 text-sm text-cream/70">Estimate for {qty.toLocaleString("en-IN")}</p>
            <p className="font-display text-2xl font-semibold text-gold-soft">{inr(unit * qty)} <span className="text-sm font-normal text-cream/60">+ GST</span></p>
            {next && <p className="mt-2 text-xs text-cream/70">Order {(next.min - qty).toLocaleString("en-IN")} more to reach {inr(next.price)} {p.unit}.</p>}
            <button type="button" className="mt-4 w-full rounded-full bg-gradient-to-b from-[#F3DE9E] to-[#C9A24B] px-4 py-2.5 font-semibold text-cosmic-deep" onClick={() => { cartActions.add({ market: "b2b", slug: p.slug, name: p.name, unitPrice: p.price, qty, unit: p.unit, details: [] }); toast.success("Added to quote basket"); }}>Add to quote basket</button>
          </div>
        </section>
        <section>
          <SectionTitle title="Open a retailer account" />
          <ApplicationForm kind="Retailer account" submitLabel="Apply for a retailer account" fields={[
            ...BIZ_FIELDS,
            { name: "store", label: "Store type", type: "select", options: ["Puja / religious store", "Gem & jewellery store", "Crystal / wellness store", "Online store", "Distributor"], required: true },
            { name: "spend", label: "Expected quarterly purchase", type: "select", options: RETAIL_TIERS.map((t) => t.spend), required: true },
            { name: "notes", label: "Categories you're interested in", type: "textarea" },
          ]} />
        </section>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Ashram & Spiritual Centre Accounts ─────────────────────────
export function Ashrams() {
  return (
    <PageShell title="Ashram & Spiritual Centre Accounts">
      <ShopBar market="b2b" />
      <PageHeader title="Ashram & Spiritual Centre Accounts" subtitle="Recurring supplies for ashrams, temples, yoga and meditation centres — scheduled deliveries, one monthly invoice, and festival planning support." crumbs={[{ label: "Business", to: "/business" }]} side={["Recurring", "Invoiced", "Festival-ready"]} />
      <Container className="grid gap-8 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-4">
          {([[PackageCheck, "Standing orders", "Ghee, samagri, camphor, kalawa and diyas delivered weekly or monthly."], [ClipboardList, "Festival planning", "We help plan quantities for Navratri, Diwali, Shivaratri and annual utsavs."], [FileText, "Trust-friendly invoicing", "One GST invoice per month; donation-receipt friendly line items."], [Landmark, "Temple ware", "Bells, deepa stands and abhishek sets made to order."]] as [typeof Boxes, string, string][]).map(([I, t, d]) => (
            <div key={t} className="card-cream flex gap-4 p-5"><I className="h-8 w-8 shrink-0 text-cosmic" strokeWidth={1.4} aria-hidden /><div><h3 className="font-display text-xl font-semibold text-plum">{t}</h3><p className="text-sm text-plum/70">{d}</p></div></div>
          ))}
          <div className="flex flex-wrap gap-2"><Link to="/business/c/samagri" className="btn-outline-plum">Samagri</Link><Link to="/business/c/temple" className="btn-outline-plum">Temple supply</Link></div>
        </div>
        <ApplicationForm kind="Ashram / spiritual centre account" submitLabel="Request an account" fields={[
          ...BIZ_FIELDS,
          { name: "type", label: "Organisation type", type: "select", options: ["Ashram", "Temple / trust", "Yoga or meditation centre", "Gurudwara / other place of worship", "Event organiser"], required: true },
          { name: "regno", label: "Trust / society registration no. (optional)" },
          { name: "frequency", label: "Delivery frequency", type: "select", options: ["Weekly", "Fortnightly", "Monthly", "Festival only"], required: true },
          { name: "notes", label: "Typical monthly needs", type: "textarea", placeholder: "e.g. 20 kg samagri, 10 kg ghee, 500 diyas" },
        ]} />
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Custom Yantra Manufacturing ─────────────────────────
const Y_TYPES = ["Sri Yantra", "Navagraha", "Kuber", "Ganesha", "Saraswati", "Vastu Purush", "Mahamrityunjaya", "Single planet"] as const;
const MATERIALS: { id: string; label: string; mult: number; fill: string; edge: string }[] = [
  { id: "copper", label: "Copper", mult: 1, fill: "#C46A3C", edge: "#7A3A1C" },
  { id: "brass", label: "Brass", mult: 1.1, fill: "#D4AF37", edge: "#8C6B12" },
  { id: "panch", label: "Panchdhatu", mult: 1.45, fill: "#B8925A", edge: "#6E5228" },
  { id: "silverplated", label: "Silver-plated", mult: 1.8, fill: "#D9DDE2", edge: "#8A9099" },
  { id: "silver", label: "Sterling silver", mult: 6, fill: "#EEF1F4", edge: "#9AA1AA" },
];
const SIZES = [3, 4, 6, 9, 12];
const FINISH: { id: string; label: string; add: number }[] = [
  { id: "engraved", label: "Deep engraved", add: 0 },
  { id: "embossed", label: "Embossed (raised)", add: 0.25 },
  { id: "gold", label: "24k gold-plated lines", add: 0.6 },
];

function YantraPreview({ fill, edge, kind, text }: { fill: string; edge: string; kind: string; text: string }) {
  const tri = (r: number, up: boolean, rot = 0) => {
    const pts = [0, 1, 2].map((i) => { const a = ((up ? -90 : 90) + i * 120 + rot) * Math.PI / 180; return `${Math.cos(a) * r},${Math.sin(a) * r}`; });
    return pts.join(" ");
  };
  return (
    <svg viewBox="-110 -110 220 220" className="h-full w-full" role="img" aria-label={`Preview of a ${kind} plate`}>
      <defs>
        <linearGradient id="ym" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0.45" /><stop offset="45%" stopColor={fill} /><stop offset="100%" stopColor={edge} /></linearGradient>
      </defs>
      <rect x="-100" y="-100" width="200" height="200" rx="6" fill="url(#ym)" stroke={edge} strokeWidth="2" />
      <g fill="none" stroke={edge} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M-88 -88 H-20 V-96 H20 V-88 H88 V-20 H96 V20 H88 V88 H20 V96 H-20 V88 H-88 V20 H-96 V-20 H-88 Z" />
        <circle r="74" /><circle r="66" />
        {Array.from({ length: 16 }, (_, i) => { const a = (i * 22.5) * Math.PI / 180, b = ((i + 0.5) * 22.5) * Math.PI / 180, c = ((i + 1) * 22.5) * Math.PI / 180; return <path key={i} d={`M ${Math.cos(a) * 58} ${Math.sin(a) * 58} Q ${Math.cos(b) * 72} ${Math.sin(b) * 72} ${Math.cos(c) * 58} ${Math.sin(c) * 58}`} />; })}
        <circle r="58" />
        {kind === "Sri Yantra" ? (
          <>{[52, 44, 36, 26].map((r, i) => <polygon key={`u${r}`} points={tri(r, true, i * 0)} />)}{[50, 40, 31, 22, 14].map((r) => <polygon key={`d${r}`} points={tri(r, false)} />)}<circle r="2.5" fill={edge} /></>
        ) : kind === "Navagraha" || kind === "Kuber" || kind === "Single planet" ? (
          <g>{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-36 + c * 24} y={-36 + r * 24} width="24" height="24" />))}
            {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <text key={`t${r}${c}`} x={-24 + c * 24} y={-24 + r * 24} textAnchor="middle" dominantBaseline="central" fill={edge} stroke="none" fontSize="11" fontFamily="serif">{[[4, 9, 2], [3, 5, 7], [8, 1, 6]][r][c] + (kind === "Kuber" ? 23 : 0)}</text>))}
          </g>
        ) : (
          <><polygon points={tri(46, true)} /><polygon points={tri(46, false)} /><circle r="18" /><text y="2" textAnchor="middle" dominantBaseline="central" fill={edge} stroke="none" fontSize="20" fontFamily="serif">ॐ</text></>
        )}
      </g>
      {text && <text y="106" textAnchor="middle" fill={edge} fontSize="7" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1">{text.toUpperCase()}</text>}
    </svg>
  );
}

export function YantraBuilder() {
  const [type, setType] = useState<string>(Y_TYPES[0]);
  const [mat, setMat] = useState("copper");
  const [size, setSize] = useState(4);
  const [finish, setFinish] = useState("engraved");
  const [qty, setQty] = useState(25);
  const [brand, setBrand] = useState("");
  const [frame, setFrame] = useState(false);
  const m = MATERIALS.find((x) => x.id === mat)!;
  const f = FINISH.find((x) => x.id === finish)!;
  const price = useMemo(() => {
    const base = 180 * Math.pow(size / 3, 1.7) * m.mult * (1 + f.add) + (frame ? 220 : 0) + (brand.trim() ? 15 : 0);
    const disc = qty >= 500 ? 0.22 : qty >= 200 ? 0.15 : qty >= 100 ? 0.1 : qty >= 50 ? 0.05 : 0;
    return { unit: Math.round(base * (1 - disc)), disc };
  }, [size, m, f, frame, brand, qty]);
  const toolingFee = 2500;
  const add = () => {
    cartActions.add({ market: "b2b", name: `Custom ${type} yantra`, unitPrice: price.unit, qty, unit: "per plate", image: "/shop/shop_yantras.webp", details: [m.label, `${size} in`, f.label, ...(frame ? ["Wooden frame"] : []), ...(brand.trim() ? [`Reverse engraving: “${brand.trim()}”`] : []), `One-time tooling ${inr(toolingFee)} (quoted)`] });
    toast.success("Custom yantra added to your quote basket");
  };
  return (
    <PageShell title="Custom Yantra Manufacturing">
      <ShopBar market="b2b" />
      <PageHeader title="Custom Yantra Manufacturing" subtitle="Configure plates for your store, temple or practice. Drawn to traditional proportions, made in batches from 10 pieces." crumbs={[{ label: "Business", to: "/business" }]} side={["Type", "Metal", "Engraving"]} />
      <Container className="grid gap-8 pb-14 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-5">
          <div className="card-cream space-y-5 p-5 sm:p-6">
            <div><p className="mb-2 text-sm font-semibold text-plum">Yantra</p><Segmented<string> label="Yantra type" value={type} onChange={setType} options={Y_TYPES.map((t) => ({ id: t, label: t }))} /></div>
            <div><p className="mb-2 text-sm font-semibold text-plum">Material</p><Segmented<string> label="Material" value={mat} onChange={setMat} options={MATERIALS.map((x) => ({ id: x.id, label: x.label }))} /></div>
            <div><p className="mb-2 text-sm font-semibold text-plum">Size (square)</p><Segmented<string> label="Size" value={String(size)} onChange={(v) => setSize(Number(v))} options={SIZES.map((s) => ({ id: String(s), label: `${s} in` }))} /></div>
            <div><p className="mb-2 text-sm font-semibold text-plum">Finish</p><Segmented<string> label="Finish" value={finish} onChange={setFinish} options={FINISH.map((x) => ({ id: x.id, label: x.label }))} /></div>
            <div>
              <label htmlFor="y-brand" className="text-sm font-semibold text-plum">Reverse / border engraving (optional, +₹15 per plate)</label>
              <input id="y-brand" maxLength={40} value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Your store or temple name" className="field mt-1" />
              <p className="mt-1 text-xs text-plum/55">{40 - brand.length} characters left</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-plum"><input type="checkbox" checked={frame} onChange={(e) => setFrame(e.target.checked)} className="h-4 w-4 accent-[#5A1420]" /> Add wooden frame (+₹220)</label>
            <div className="flex flex-wrap items-center gap-3"><QtyStepper value={qty} onChange={setQty} min={10} step={5} /><span className="text-sm text-plum/60">Volume discount: 50+ 5% · 100+ 10% · 200+ 15% · 500+ 22%</span></div>
          </div>
          <PlaceholderNote />
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-[120px]">
          <div className="overflow-hidden rounded-[18px] bg-[radial-gradient(120%_90%_at_50%_30%,#16704F,#0B4A36_55%,#062A1F)] p-8 shadow-[0_30px_50px_-30px_hsl(163_78%_8%/0.7)]">
            <div className="mx-auto aspect-square transition-all duration-300" style={{ width: `${55 + (SIZES.indexOf(size) / (SIZES.length - 1)) * 45}%` }}>
              <YantraPreview fill={m.fill} edge={m.edge} kind={type} text={brand.trim()} />
            </div>
          </div>
          <div className="rounded-[14px] bg-cosmic-deep p-5 text-cream" aria-live="polite">
            <p className="text-sm text-cream/70">{type} · {m.label} · {size} in · {f.label}</p>
            <p className="mt-1 font-display text-4xl font-semibold">{inr(price.unit)} <span className="text-base font-normal text-cream/60">per plate</span></p>
            {price.disc > 0 && <p className="text-sm text-gold-soft">{Math.round(price.disc * 100)}% volume discount applied</p>}
            <p className="mt-2 text-sm text-cream/75">{qty} plates ≈ <strong className="text-cream">{inr(price.unit * qty)}</strong> + one-time tooling {inr(toolingFee)} + GST</p>
            <p className="text-xs text-cream/60">Lead time: {qty > 200 ? "4–5 weeks" : "2–3 weeks"} after artwork approval</p>
            <button type="button" onClick={add} className="mt-4 w-full rounded-full bg-gradient-to-b from-[#F3DE9E] to-[#C9A24B] px-4 py-3 font-semibold text-cosmic-deep transition-transform hover:-translate-y-0.5">Add to quote basket</button>
            <Link to="/shop/cart?m=b2b" className="mt-2 block text-center text-sm font-semibold text-gold-soft hover:underline">View quote basket</Link>
          </div>
        </aside>
      </Container>
    </PageShell>
  );
}
