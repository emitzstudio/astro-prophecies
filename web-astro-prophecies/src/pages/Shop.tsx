import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, ShieldCheck, Trash2, Truck, Package, Building2, Printer, AlertTriangle, CheckCircle2, Mail, Clock } from "lucide-react";
import { toast } from "sonner";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { RealmIcon } from "@/components/RealmIcon";
import { ProductCard, ProductVisual, QtyStepper, PlaceholderNote, ShopBar, linePrice } from "@/components/shop/ShopParts";
import { Segmented, Toggle } from "@/components/tarot/TarotParts";
import { CATEGORIES, CATEGORY_BY_ID, PRODUCTS, PRODUCT_BY_SLUG, productImage, tierPrice, inr, ORDER_EMAIL, type Product, type Market } from "@/data/shop";
import { cartActions, useCart, useOrders } from "@/lib/cart";
import { cn } from "@/lib/utils";

const FREE_SHIP = 999;
const STD_SHIP = 79;
const EXPRESS = 149;

// ───────────────────────── Shop home ─────────────────────────
export function ShopHome() {
  const cats = CATEGORIES.filter((c) => c.market === "b2c");
  const featured = ["yellow-sapphire-pukhraj", "rudraksha-5-mukhi-mala", "sri-yantra-copper", "brass-puja-thali-set", "navagraha-bracelet", "diwali-box", "singing-bowl", "temple-agarbatti"].map((s) => PRODUCT_BY_SLUG[s]);
  const tools: [string, string, string, string][] = [
    ["/shop/tools/gemstone", "Gemstone Recommendation", "From your Lagna — with honest cautions", "gem"],
    ["/shop/tools/rudraksha", "Rudraksha Calculator", "Planet → mukhi, and what to check", "sparkles"],
    ["/shop/alignment", "Deity & Planet Finder", "Day, deity, mantra, colour, yantra", "sun"],
    ["/shop/energisation", "Energisation & Prana-Pratishta", "What we do, step by step — free", "flame"],
    ["/shop/certification", "Lab Certification", "How to verify any report yourself", "badge"],
  ];
  return (
    <PageShell title="Shop">
      <ShopBar market="b2c" />
      <PageHeader title="Shop" subtitle="Gemstones, rudraksha, puja articles and yantras — lab-reported where it matters, with free remedies always offered first." crumbs={[{ label: "Home", to: "/" }]} side={["Honest", "Certified", "Optional"]} />
      <Container className="pb-4"><PlaceholderNote /></Container>

      <section aria-labelledby="cat-h" className="py-8">
        <Container>
          <SectionTitle title="Shop by category" sub="Ten collections for home practice, study and giving." />
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
            {cats.map((c, i) => (
              <li key={c.id}>
                <Link to={`/shop/c/${c.id}`} style={{ animationDelay: `${i * 0.04}s` }} className="rise-in group relative block aspect-[4/5] overflow-hidden rounded-[16px] shadow-[0_18px_34px_-22px_hsl(163_78%_8%/0.7)] ring-1 ring-gold/30">
                  <img src={c.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#04150F] via-[#04150F]/35 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                    <span className="block font-display text-lg font-semibold leading-tight text-cream sm:text-xl">{c.name}</span>
                    <span className="mt-0.5 block text-xs text-cream/75">{c.sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="tools-h" className="band-cosmic py-12">
        <Container>
          <SectionTitle light title="Choose with care" sub="Free guides and calculators — use these before you buy anything." />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {tools.map(([to, t, d, icon]) => (
              <li key={to}>
                <Link to={to} className="group flex h-full flex-col rounded-[14px] border border-gold/30 bg-white/[0.06] p-4 transition-colors hover:border-gold hover:bg-white/10">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/15 ring-1 ring-gold/40"><RealmIcon name={icon} className="h-5 w-5 text-gold-soft" /></span>
                  <span className="mt-3 font-display text-xl font-semibold leading-tight text-cream">{t}</span>
                  <span className="mt-1 text-sm text-cream/70">{d}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-gold-soft">Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <SectionTitle title="Featured" sub="A few favourites from each collection." />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{featured.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
        </Container>
      </section>

      <section className="pb-14">
        <Container>
          <div className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#0F6B4F] to-[#072B21] p-6 text-cream sm:p-8">
            <img loading="lazy" decoding="async" src="/shop/b2b_temple.webp" alt="" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-50 [mask-image:linear-gradient(90deg,transparent,black)] md:block" />
            <div className="relative max-w-xl">
              <p className="eyebrow text-gold-soft">For business</p>
              <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Temples, retailers, astrologers & corporate gifting</h2>
              <p className="mt-2 text-cream/80">Wholesale lots with MOQ, tiered pricing, samples and quotes — plus custom yantra manufacturing.</p>
              <Link to="/business" className="btn-outline-gold mt-5"><Building2 className="h-4 w-4" /> Visit Business (B2B)</Link>
            </div>
          </div>
        </Container>
      </section>
    </PageShell>
  );
}

// ───────────────────────── Category (both markets) ─────────────────────────
type Sort = "featured" | "low" | "high";
export function ShopCategory({ market }: { market: Market }) {
  const { cat = "" } = useParams();
  const c = CATEGORY_BY_ID[cat];
  const [sort, setSort] = useState<Sort>("featured");
  const [planet, setPlanet] = useState<string>("all");
  const base = market === "b2b" ? "/business" : "/shop";
  const list = useMemo(() => {
    let l = PRODUCTS.filter((p) => p.cat === cat);
    if (planet !== "all") l = l.filter((p) => p.planet === planet);
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [cat, sort, planet]);
  if (!c || c.market !== market) return <Navigate to={base} replace />;
  const hasPlanets = PRODUCTS.some((p) => p.cat === cat && p.planet);
  const siblings = CATEGORIES.filter((x) => x.market === market);
  return (
    <PageShell title={c.name}>
      <ShopBar market={market} />
      <section className="relative overflow-hidden">
        <img loading="lazy" decoding="async" src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#04150F] via-[#04150F]/80 to-[#04150F]/20" />
        <Container className="relative py-12 text-cream sm:py-16">
          <nav aria-label="Breadcrumb" className="text-sm text-cream/70"><Link to={base} className="hover:text-cream">{market === "b2b" ? "Business" : "Shop"}</Link> / <span className="text-cream">{c.name}</span></nav>
          <h1 className="mt-2 max-w-2xl font-display text-4xl font-semibold sm:text-5xl">{c.name}</h1>
          <p className="mt-2 max-w-xl text-cream/80">{c.blurb}</p>
        </Container>
      </section>
      <Container className="py-8">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Segmented<Sort> label="Sort" value={sort} onChange={setSort} options={[{ id: "featured", label: "Featured" }, { id: "low", label: "Price ↑" }, { id: "high", label: "Price ↓" }]} />
          {hasPlanets && (
            <select aria-label="Filter by planet" value={planet} onChange={(e) => setPlanet(e.target.value)} className="field w-auto py-1.5">
              <option value="all">All planets</option>
              {["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"].map((id) => <option key={id} value={id}>{({ Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" } as Record<string, string>)[id]}</option>)}
            </select>
          )}
          <span className="text-sm text-plum/60">{list.length} item{list.length === 1 ? "" : "s"}</span>
        </div>
        {cat === "gemstones" && (
          <p className="mb-5 flex items-start gap-2 rounded-xl border border-saffron/40 bg-saffron/5 px-4 py-3 text-sm text-plum/85">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-deep" aria-hidden />
            <span>Gemstones are the last step of the <Link to="/remedies" className="font-semibold underline">Remedy Ladder</Link>. Not sure which stone suits your chart? Try the <Link to="/shop/tools/gemstone" className="font-semibold underline">Gemstone Recommendation</Link> first.</span>
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
        {!list.length && <p className="py-10 text-center text-plum/60">Nothing here for that filter.</p>}
        <PlaceholderNote className="mt-8" />
        <div className="mt-8 flex flex-wrap gap-2">
          {siblings.filter((x) => x.id !== cat).map((x) => <Link key={x.id} to={`${base}/c/${x.id}`} className="rounded-full border border-gold/50 px-3 py-1.5 text-sm font-semibold text-plum hover:border-magenta hover:text-magenta">{x.name}</Link>)}
        </div>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Product (both markets) ─────────────────────────
function priceWithOptions(p: Product, chosen: Record<string, string>) {
  let price = p.price;
  for (const v of Object.values(chosen)) {
    const ct = /^(\d+(?:\.\d+)?) ct$/.exec(v);
    if (ct && p.unit === "per carat") price *= parseFloat(ct[1]);
  }
  for (const v of Object.values(chosen)) {
    const pct = /\(\+(\d+)%\)/.exec(v); if (pct) price *= 1 + parseInt(pct[1], 10) / 100;
    const add = /\(\+₹([\d,]+)\)/.exec(v); if (add) price += parseInt(add[1].replace(/,/g, ""), 10);
  }
  return Math.round(price);
}

export function ShopProduct({ market }: { market: Market }) {
  const { slug = "" } = useParams();
  const p = PRODUCT_BY_SLUG[slug];
  const [chosen, setChosen] = useState<Record<string, string>>(() => Object.fromEntries((p?.options ?? []).map((o) => [o.label, o.values[0]])));
  const [qty, setQty] = useState(p?.moq ?? 1);
  const [energise, setEnergise] = useState(false);
  const [sample, setSample] = useState(false);
  const base = market === "b2b" ? "/business" : "/shop";
  if (!p || p.market !== market) return <Navigate to={base} replace />;
  const c = CATEGORY_BY_ID[p.cat];
  const b2b = market === "b2b";
  const perCarat = p.unit === "per carat" && Object.values(chosen).some((v) => / ct$/.test(v));
  const unitPrice = b2b ? tierPrice(p, qty) : priceWithOptions(p, chosen);
  const unitLabel = perCarat ? "per stone" : p.unit;
  const add = () => {
    const details = [...Object.entries(chosen).map(([k, v]) => `${k}: ${v}`), ...(energise ? ["Energisation: requested (free)"] : [])];
    cartActions.add({ market, slug: p.slug, name: p.name, unitPrice: b2b ? p.price : unitPrice, qty: sample ? 1 : qty, unit: sample ? "sample" : unitLabel, image: productImage(p), details: sample ? ["Sample request", ...details] : details, sample });
    toast.success(`${sample ? "Sample request" : p.name} added`, { action: { label: b2b ? "View basket" : "View cart", onClick: () => window.location.assign(`/shop/cart${b2b ? "?m=b2b" : ""}`) } });
  };
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.slug !== p.slug).slice(0, 4);
  return (
    <PageShell title={p.name}>
      <ShopBar market={market} />
      <Container className="py-6">
        <nav aria-label="Breadcrumb" className="text-sm text-plum/60"><Link to={base} className="hover:text-plum">{b2b ? "Business" : "Shop"}</Link> / <Link to={`${base}/c/${c.id}`} className="hover:text-plum">{c.name}</Link></nav>
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative aspect-square overflow-hidden rounded-[18px] ring-1 ring-gold/30 shadow-[0_30px_50px_-30px_hsl(163_78%_8%/0.7)]">
            <ProductVisual product={p} big />
          </div>
          <div>
            <p className="eyebrow text-gold">{c.name}</p>
            <h1 className="mt-1 font-display text-4xl font-semibold leading-tight text-plum sm:text-5xl">{p.name}</h1>
            <p className="mt-2 text-lg text-plum/75">{p.short}</p>
            <p className="mt-4 font-display text-3xl font-semibold text-plum">{inr(unitPrice)} <span className="font-sans text-base font-normal text-plum/60">{unitLabel}{b2b ? " · GST extra" : " · incl. taxes"}</span></p>
            {perCarat && <p className="text-sm text-plum/60">{inr(p.price)} per carat × chosen weight</p>}
            <p className="mt-4 text-plum/85">{p.desc}</p>

            {p.options?.map((o) => (
              <div key={o.label} className="mt-5">
                <p className="mb-2 text-sm font-semibold text-plum">{o.label}</p>
                <Segmented<string> label={o.label} value={chosen[o.label]} onChange={(v) => setChosen((s) => ({ ...s, [o.label]: v }))} options={o.values.map((v) => ({ id: v, label: v }))} />
              </div>
            ))}

            {b2b && p.tiers && (
              <div className="mt-5 overflow-hidden rounded-xl border border-gold/40">
                <table className="table-cream w-full">
                  <thead><tr><th>Quantity</th><th>Price {p.unit}</th><th>Saving</th></tr></thead>
                  <tbody>
                    {p.tiers.map((t, i) => {
                      const active = tierPrice(p, qty) === t.price && qty >= t.min;
                      return <tr key={t.min} className={active ? "bg-gold/15 font-semibold" : ""}><td>{t.min.toLocaleString("en-IN")}{i === p.tiers!.length - 1 ? "+" : `–${(p.tiers![i + 1].min - 1).toLocaleString("en-IN")}`}</td><td>{inr(t.price)}</td><td>{i === 0 ? "—" : `${Math.round((1 - t.price / p.tiers![0].price) * 100)}%`}</td></tr>;
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!sample && <QtyStepper value={qty} onChange={setQty} min={p.moq ?? 1} step={p.step ?? 1} />}
              <button type="button" onClick={add} className="btn-saffron">{b2b ? (sample ? "Request sample" : "Add to quote basket") : "Add to cart"}</button>
              {!b2b && <span className="text-sm text-plum/60">Total {inr(unitPrice * qty)}</span>}
              {b2b && !sample && <span className="text-sm text-plum/60">≈ {inr(unitPrice * qty)} + GST</span>}
            </div>
            {b2b && <p className="mt-2 text-sm text-plum/60">MOQ {p.moq?.toLocaleString("en-IN")} · in steps of {p.step} · lead time {p.lead}</p>}
            {b2b && p.sample && <div className="mt-3"><Toggle checked={sample} onChange={setSample}>Request a paid sample first (price confirmed in the quote)</Toggle></div>}
            {!b2b && p.energise && (
              <div className="mt-4 rounded-xl border border-gold/40 bg-white p-3">
                <Toggle checked={energise} onChange={setEnergise}>Add free energisation (prana-pratishta)</Toggle>
                <p className="mt-1 pl-[52px] text-xs text-plum/60">Optional and free. <Link to="/shop/energisation" className="underline">What we do</Link></p>
              </div>
            )}
            {p.planet && ["Sa", "Ra", "Ke"].includes(p.planet) && (
              <p className="mt-4 flex gap-2 rounded-xl bg-saffron/10 p-3 text-sm text-plum/85"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-deep" aria-hidden /> Tradition treats this stone with caution. Please <Link to="/consult" className="font-semibold underline">consult</Link> before wearing, and consider a <Link to="/remedies" className="font-semibold underline">free remedy</Link> first.</p>
            )}

            <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-gold/30 pt-4 text-sm">
              {p.details.map(([k, v]) => <div key={k} className="contents"><dt className="font-semibold text-plum/70">{k}</dt><dd className="text-plum">{v}</dd></div>)}
            </dl>
            <ul className="mt-5 grid gap-2 text-sm text-plum/75 sm:grid-cols-2">
              {p.labReport && <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-teal" aria-hidden /> <Link to="/shop/certification" className="hover:underline">How to verify the lab report</Link></li>}
              <li className="flex gap-2"><Truck className="h-4 w-4 text-teal" aria-hidden /> {b2b ? "Freight quoted with your order" : `Free delivery over ${inr(FREE_SHIP)}`}</li>
              <li className="flex gap-2"><Clock className="h-4 w-4 text-teal" aria-hidden /> {b2b ? `Lead time ${p.lead}` : "Ships in 2–4 working days"}</li>
              {!b2b && <li className="flex gap-2"><Package className="h-4 w-4 text-teal" aria-hidden /> 7-day return on unworn items</li>}
            </ul>
            <PlaceholderNote className="mt-6" />
          </div>
        </div>
        {related.length > 0 && (
          <section className="mt-14">
            <SectionTitle title="You may also like" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{related.map((x) => <ProductCard key={x.slug} p={x} />)}</div>
          </section>
        )}
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Cart ─────────────────────────
function useMarketParam(): Market {
  const [sp] = useSearchParams();
  return sp.get("m") === "b2b" ? "b2b" : "b2c";
}

function totals(market: Market, lines: ReturnType<typeof useCart>, express = false) {
  const subtotal = lines.reduce((a, l) => a + linePrice(l) * l.qty, 0);
  const shipping = market === "b2b" || !lines.length ? 0 : (subtotal >= FREE_SHIP ? 0 : STD_SHIP) + (express ? EXPRESS : 0);
  return { subtotal, shipping, total: subtotal + shipping };
}

export function Cart() {
  const market = useMarketParam();
  const lines = useCart(market);
  const other = useCart(market === "b2b" ? "b2c" : "b2b");
  const { subtotal, shipping, total } = totals(market, lines);
  const b2b = market === "b2b";
  return (
    <PageShell title={b2b ? "Quote basket" : "Cart"}>
      <ShopBar market={market} />
      <PageHeader title={b2b ? "Quote basket" : "Your cart"} subtitle={b2b ? "Build a request for quotation. Final prices, GST and freight are confirmed in a proforma invoice." : "Review your items. Nothing is charged online — we confirm every order before payment."} crumbs={[{ label: b2b ? "Business" : "Shop", to: b2b ? "/business" : "/shop" }]} />
      <Container className="grid gap-8 pb-14 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          {other.length > 0 && <p className="mb-4 text-sm text-plum/70">You also have {other.length} item{other.length === 1 ? "" : "s"} in your <Link className="font-semibold underline" to={`/shop/cart${b2b ? "" : "?m=b2b"}`}>{b2b ? "retail cart" : "business quote basket"}</Link>.</p>}
          {!lines.length ? (
            <div className="card-cream p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-gold" aria-hidden />
              <p className="mt-3 font-display text-2xl text-plum">{b2b ? "Your quote basket is empty" : "Your cart is empty"}</p>
              <Link to={b2b ? "/business" : "/shop"} className="btn-saffron mt-4">Browse {b2b ? "supply categories" : "the shop"}</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {lines.map((l) => {
                const p = l.slug ? PRODUCT_BY_SLUG[l.slug] : undefined;
                const price = linePrice(l);
                return (
                  <li key={l.id} className="card-cream flex gap-4 p-3 sm:p-4">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                      {p ? <ProductVisual product={p} /> : l.image ? <img loading="lazy" decoding="async" src={l.image} alt="" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-cosmic" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-xl font-semibold leading-tight text-plum">{p ? <Link to={`/${p.market === "b2b" ? "business" : "shop"}/p/${p.slug}`} className="hover:text-magenta">{l.name}</Link> : l.name}</h3>
                        <button type="button" onClick={() => cartActions.remove(l.id)} aria-label={`Remove ${l.name}`} className="rounded-full p-1.5 text-plum/50 hover:bg-plum/10 hover:text-plum"><Trash2 className="h-4 w-4" /></button>
                      </div>
                      {l.details.length > 0 && <p className="mt-0.5 text-xs text-plum/60">{l.details.join(" · ")}</p>}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        {l.sample ? <span className="text-sm text-plum/70">Sample · price confirmed in quote</span>
                          : <QtyStepper value={l.qty} onChange={(n) => cartActions.setQty(l.id, n)} min={p?.moq ?? 1} step={p?.step ?? 1} />}
                        {!l.sample && <span className="text-right text-sm text-plum/70">{inr(price)} {l.unit}<br /><strong className="text-base text-plum">{inr(price * l.qty)}</strong></span>}
                      </div>
                      {p?.moq && !l.sample && l.qty < p.moq && <p className="mt-1 text-xs font-semibold text-destructive">Minimum order is {p.moq}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-[120px]">
          <div className="card-cream p-5">
            <h2 className="font-display text-2xl font-semibold text-plum">Summary</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(subtotal)}</dd></div>
              <div className="flex justify-between"><dt>{b2b ? "Freight" : "Delivery"}</dt><dd>{b2b ? "Quoted" : shipping ? inr(shipping) : lines.length ? "Free" : "—"}</dd></div>
              {b2b && <div className="flex justify-between"><dt>GST</dt><dd>On proforma</dd></div>}
              <div className="flex justify-between border-t border-gold/30 pt-2 text-base font-semibold text-plum"><dt>{b2b ? "Estimated" : "Total"}</dt><dd>{inr(total)}</dd></div>
            </dl>
            {!b2b && subtotal > 0 && subtotal < FREE_SHIP && <p className="mt-2 text-xs text-teal-deep">Add {inr(FREE_SHIP - subtotal)} more for free delivery.</p>}
            <Link to={`/shop/checkout${b2b ? "?m=b2b" : ""}`} aria-disabled={!lines.length} className={cn("btn-saffron mt-4 w-full", !lines.length && "pointer-events-none opacity-50")}>{b2b ? "Continue to quote request" : "Checkout"} <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <PlaceholderNote />
        </aside>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Checkout ─────────────────────────
const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other / outside India"];

export function Checkout() {
  const market = useMarketParam();
  const b2b = market === "b2b";
  const lines = useCart(market);
  const nav = useNavigate();
  const [express, setExpress] = useState(false);
  const [payment, setPayment] = useState<string>(b2b ? "Proforma — bank transfer (advance)" : "Cash on delivery");
  const [v, setV] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { subtotal, shipping, total } = totals(market, lines, express);
  if (!lines.length) return <Navigate to={`/shop/cart${b2b ? "?m=b2b" : ""}`} replace />;
  const fields: { name: string; label: string; type?: string; req?: boolean; full?: boolean; auto?: string }[] = [
    ...(b2b ? [{ name: "company", label: "Company / organisation", req: true, full: true }, { name: "gstin", label: "GSTIN (optional)" }, { name: "role", label: "Your role" }] : []),
    { name: "name", label: "Full name", req: true, auto: "name" }, { name: "phone", label: "Mobile", type: "tel", req: true, auto: "tel" },
    { name: "email", label: "Email", type: "email", req: true, full: true, auto: "email" },
    { name: "address", label: "Address", req: true, full: true, auto: "street-address" },
    { name: "city", label: "City", req: true, auto: "address-level2" }, { name: "pin", label: "PIN code", req: true, auto: "postal-code" },
  ];
  const payments = b2b
    ? ["Proforma — bank transfer (advance)", "50% advance, balance before dispatch", "Credit terms (approved accounts only)"]
    : ["Cash on delivery", "UPI — we send a payment request after confirming", "Bank transfer — details sent after confirming"];
  const codBlocked = !b2b && payment === "Cash on delivery" && total > 10000;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    for (const f of fields) if (f.req && !(v[f.name] ?? "").trim()) err[f.name] = "Required";
    if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) err.email = "Enter a valid email";
    if (v.phone && v.phone.replace(/\D/g, "").length < 10) err.phone = "Enter a 10-digit mobile";
    if (v.pin && !/^\d{6}$/.test(v.pin.trim()) && v.state !== "Other / outside India") err.pin = "PIN should be 6 digits";
    if (!v.state) err.state = "Required";
    if (v.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/i.test(v.gstin.trim())) err.gstin = "15 characters, e.g. 27ABCDE1234F1Z5";
    const moqIssue = lines.find((l) => { const p = l.slug ? PRODUCT_BY_SLUG[l.slug] : undefined; return p?.moq && !l.sample && l.qty < p.moq; });
    setErrors(err);
    if (Object.keys(err).length) { toast.error("Please check the highlighted fields"); return; }
    if (moqIssue) { toast.error(`${moqIssue.name} is below the minimum order`); return; }
    if (codBlocked) { toast.error("Cash on delivery is available up to ₹10,000"); return; }
    const snapshot = lines.map((l) => ({ ...l, unitPrice: linePrice(l) }));
    const order = cartActions.placeOrder({ market, lines: snapshot, subtotal, shipping, total, customer: { ...v, ...(express ? { delivery: "Express" } : { delivery: b2b ? "Freight (quoted)" : "Standard" }) }, payment });
    nav(`/shop/orders?placed=${order.id}`);
  };
  const input = (f: (typeof fields)[number]) => (
    <div key={f.name} className={f.full ? "sm:col-span-2" : ""}>
      <label htmlFor={`co-${f.name}`} className="text-sm font-semibold text-plum">{f.label}{f.req && <span className="text-saffron-deep"> *</span>}</label>
      <input id={`co-${f.name}`} type={f.type ?? "text"} autoComplete={f.auto} value={v[f.name] ?? ""} aria-invalid={!!errors[f.name]}
        onChange={(e) => { setV((s) => ({ ...s, [f.name]: e.target.value })); setErrors((x) => { const n = { ...x }; delete n[f.name]; return n; }); }}
        className={cn("field mt-1", errors[f.name] && "border-destructive")} />
      {errors[f.name] && <p className="mt-1 text-xs font-semibold text-destructive">{errors[f.name]}</p>}
    </div>
  );
  return (
    <PageShell title="Checkout">
      <ShopBar market={market} />
      <PageHeader title={b2b ? "Request a quote" : "Checkout"} subtitle={b2b ? "Tell us where to deliver and how you prefer to pay. We reply with a proforma invoice — nothing is charged now." : "No online payment is taken. We confirm stock and price, then you pay by your chosen method."} crumbs={[{ label: b2b ? "Quote basket" : "Cart", to: `/shop/cart${b2b ? "?m=b2b" : ""}` }]} />
      <Container className="pb-14">
        <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <fieldset className="card-cream grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <legend className="sr-only">{b2b ? "Business and delivery details" : "Delivery details"}</legend>
              <h2 className="font-display text-2xl font-semibold text-plum sm:col-span-2">{b2b ? "Business & delivery" : "Delivery address"}</h2>
              {fields.slice(0, -2).map(input)}
              {fields.slice(-2).map(input)}
              <div className="sm:col-span-2">
                <label htmlFor="co-state" className="text-sm font-semibold text-plum">State <span className="text-saffron-deep">*</span></label>
                <select id="co-state" value={v.state ?? ""} onChange={(e) => { setV((s) => ({ ...s, state: e.target.value })); setErrors((x) => { const n = { ...x }; delete n.state; return n; }); }} className={cn("field mt-1", errors.state && "border-destructive")} aria-invalid={!!errors.state}>
                  <option value="">Choose…</option>{STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                {errors.state && <p className="mt-1 text-xs font-semibold text-destructive">{errors.state}</p>}
              </div>
              {b2b && (
                <div className="sm:col-span-2">
                  <label htmlFor="co-notes" className="text-sm font-semibold text-plum">Notes for our team (branding, delivery window, packing)</label>
                  <textarea id="co-notes" rows={3} value={v.notes ?? ""} onChange={(e) => setV((s) => ({ ...s, notes: e.target.value }))} className="field mt-1" />
                </div>
              )}
            </fieldset>
            {!b2b && (
              <fieldset className="card-cream p-5 sm:p-6">
                <legend className="sr-only">Delivery speed</legend>
                <h2 className="font-display text-2xl font-semibold text-plum">Delivery</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[[false, "Standard", "3–6 working days", subtotal >= FREE_SHIP ? "Free" : inr(STD_SHIP)], [true, "Express", "1–3 working days", `+${inr(EXPRESS)}`]].map(([val, t, d, pr]) => (
                    <label key={String(val)} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3", express === val ? "border-plum bg-plum/5" : "border-gold/40")}>
                      <input type="radio" name="speed" checked={express === val} onChange={() => setExpress(val as boolean)} className="accent-[#5A1420]" />
                      <span className="flex-1"><span className="block font-semibold text-plum">{t as string}</span><span className="text-sm text-plum/60">{d as string}</span></span>
                      <span className="text-sm font-semibold text-plum">{pr as string}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset className="card-cream p-5 sm:p-6">
              <legend className="sr-only">Payment</legend>
              <h2 className="font-display text-2xl font-semibold text-plum">{b2b ? "Payment terms" : "Payment"}</h2>
              <div className="mt-3 space-y-2">
                {payments.map((pm) => (
                  <label key={pm} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3", payment === pm ? "border-plum bg-plum/5" : "border-gold/40")}>
                    <input type="radio" name="pay" checked={payment === pm} onChange={() => setPayment(pm)} className="accent-[#5A1420]" />
                    <span className="text-plum">{pm}</span>
                  </label>
                ))}
              </div>
              {codBlocked && <p className="mt-2 text-sm font-semibold text-destructive">Cash on delivery is available for orders up to ₹10,000.</p>}
              <p className="mt-3 text-xs text-plum/60">We never ask for card numbers or OTPs by phone or chat.</p>
            </fieldset>
          </div>
          <aside className="h-fit space-y-4 lg:sticky lg:top-[120px]">
            <div className="card-cream p-5">
              <h2 className="font-display text-2xl font-semibold text-plum">Order summary</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {lines.map((l) => <li key={l.id} className="flex justify-between gap-3"><span className="min-w-0 text-plum/80">{l.name}{l.sample ? " (sample)" : ` × ${l.qty.toLocaleString("en-IN")}`}</span><span className="shrink-0">{l.sample ? "—" : inr(linePrice(l) * l.qty)}</span></li>)}
              </ul>
              <dl className="mt-3 space-y-1.5 border-t border-gold/30 pt-3 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(subtotal)}</dd></div>
                <div className="flex justify-between"><dt>{b2b ? "Freight" : "Delivery"}</dt><dd>{b2b ? "Quoted" : shipping ? inr(shipping) : "Free"}</dd></div>
                <div className="flex justify-between text-base font-semibold text-plum"><dt>{b2b ? "Estimate" : "Total"}</dt><dd>{inr(total)}</dd></div>
              </dl>
              <button type="submit" className="btn-saffron mt-4 w-full">{b2b ? "Send quote request" : "Place order"}</button>
              <p className="mt-2 text-center text-xs text-plum/60">By placing this order you agree to our <Link to="/legal/terms" className="underline">terms</Link>.</p>
            </div>
            <PlaceholderNote />
          </aside>
        </form>
      </Container>
    </PageShell>
  );
}

// ───────────────────────── Orders ─────────────────────────
export function Orders() {
  const orders = useOrders();
  const [sp] = useSearchParams();
  const placed = sp.get("placed");
  return (
    <PageShell title="Orders & quotes">
      <ShopBar market="b2c" />
      <PageHeader title="Orders & quotes" subtitle="Saved on this device. Our team confirms every order before payment." crumbs={[{ label: "Shop", to: "/shop" }]} />
      <Container className="space-y-4 pb-14">
        {placed && (
          <div role="status" className="rise-in flex items-start gap-3 rounded-[14px] border border-teal/40 bg-teal/10 p-5">
            <CheckCircle2 className="h-7 w-7 shrink-0 text-teal" aria-hidden />
            <div>
              <p className="font-display text-2xl font-semibold text-plum">Thank you — {placed} received</p>
              <p className="text-plum/75">We will confirm availability and the final amount before taking any payment. Keep this reference.</p>
            </div>
          </div>
        )}
        {!orders.length && <div className="card-cream p-10 text-center"><p className="font-display text-2xl text-plum">No orders yet</p><Link to="/shop" className="btn-saffron mt-4">Visit the shop</Link></div>}
        {orders.map((o) => {
          const body = encodeURIComponent(`${o.id}\n${o.lines.map((l) => `${l.name} × ${l.qty} — ${inr(l.unitPrice * l.qty)}`).join("\n")}\nTotal ${inr(o.total)}\nPayment: ${o.payment}\n\n${Object.entries(o.customer).map(([k, x]) => `${k}: ${x}`).join("\n")}`);
          return (
            <article key={o.id} className={cn("card-cream p-5", o.id === placed && "ring-2 ring-teal")}>
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="eyebrow text-gold">{o.market === "b2b" ? "Quote request" : "Retail order"}</p>
                  <h2 className="font-display text-2xl font-semibold text-plum">{o.id}</h2>
                  <p className="text-sm text-plum/60">{new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {o.payment}</p>
                </div>
                <span className="rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold text-plum">{o.status}</span>
              </header>
              <ul className="mt-3 divide-y divide-border/60 text-sm">
                {o.lines.map((l) => <li key={l.id} className="flex justify-between gap-3 py-1.5"><span>{l.name}{l.sample ? " (sample)" : ` × ${l.qty.toLocaleString("en-IN")}`}{l.details.length ? <span className="block text-xs text-plum/55">{l.details.join(" · ")}</span> : null}</span><span>{l.sample ? "—" : inr(l.unitPrice * l.qty)}</span></li>)}
              </ul>
              <p className="mt-2 text-right font-semibold text-plum">{o.market === "b2b" ? "Estimate" : "Total"} {inr(o.total)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn-outline-plum" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</button>
                {ORDER_EMAIL && <a className="btn-outline-plum" href={`mailto:${ORDER_EMAIL}?subject=${encodeURIComponent("Order " + o.id)}&body=${body}`}><Mail className="h-4 w-4" /> Email to us</a>}
                <button type="button" className="btn-outline-plum" onClick={() => { cartActions.removeOrder(o.id); toast("Removed from this device"); }}><Trash2 className="h-4 w-4" /> Remove</button>
              </div>
            </article>
          );
        })}
        <PlaceholderNote />
      </Container>
    </PageShell>
  );
}

