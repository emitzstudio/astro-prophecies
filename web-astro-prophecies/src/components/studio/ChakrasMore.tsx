// Seven further chakras, each built only from rules checked against the classical sources named in its method note.
import { useMemo } from "react";
import { planet, nakshatraOf, type ChartData } from "@/lib/astro/engine";
import { NAKSHATRAS, PLANET_NAMES, SEVEN_PLANETS, SIGNS, VEDIC_PLANETS, signOf, type PlanetId } from "@/lib/astro/constants";
import { binduFrom } from "@/lib/astro/vedic";
import { Pane } from "./ui";
import { labelFor, type StudioPrefs } from "./prefs";
import { cn } from "@/lib/utils";
import { BrandWatermark } from "@/components/BrandWatermark";
import { NAK28, nak28, useTransit } from "./Chakras";

const short = (n: string) => n.replace("Purva ", "P.").replace("Uttara ", "U.").replace("Bhadrapada", "Bhadra");
const idx28 = (n: string) => NAK28.indexOf(n as (typeof NAK28)[number]);
const idx27 = (n: string) => (NAKSHATRAS as readonly string[]).indexOf(n);

function useMaps(c: ChartData, use28: boolean) {
  const tr = useTransit(c);
  return useMemo(() => {
    const at = (ch: ChartData) => { const m = new Map<number, PlanetId[]>(); VEDIC_PLANETS.forEach((id) => { const lon = planet(ch, id).lon; const k = use28 ? nak28(lon) : nakshatraOf(lon).index; m.set(k, [...(m.get(k) ?? []), id]); }); return m; };
    return { nat: at(c), trn: at(tr), tr };
  }, [c, tr, use28]);
}

function Marks({ n, t, prefs, className }: { n?: PlanetId[]; t?: PlanetId[]; prefs: StudioPrefs; className?: string }) {
  if (!n?.length && !t?.length) return null;
  return (
    <span className={cn("inline-flex flex-wrap gap-x-1 text-[11px]", className)}>
      {(n ?? []).map((p) => <b key={p}>{labelFor(p, prefs.labels)}</b>)}
      {(t ?? []).map((p) => <span key={"t" + p} className="font-semibold text-[var(--st-accent)]">{labelFor(p, prefs.labels).toLowerCase()}</span>)}
    </span>
  );
}
const LEGEND = <><b>Bold</b> = natal planets, <span className="text-[var(--st-accent)]">lower-case</span> = transits now.</>;
const Side = ({ title, children }: { title: string; children: React.ReactNode }) => <Pane title={title} bodyClass="p-3 text-[12.5px] text-[var(--st-ink)] space-y-2">{children}</Pane>;
const Method = ({ children }: { children: React.ReactNode }) => <p className="border-t border-[var(--st-line)] pt-2 text-[11.5px] opacity-70">{children}</p>;

/* ───────── Shatapada (Avakahada) ───────── */
const SHATAPADA = [
  "Chu Che Cho La", "Li Lu Le Lo", "A I U E", "O Va Vi Vu", "Ve Vo Ka Ki", "Ku Gha Nga Chha", "Ke Ko Ha Hi", "Hu He Ho Da", "Di Du De Do",
  "Ma Mi Mu Me", "Mo Ta Ti Tu", "Te To Pa Pi", "Pu Sha Na Tha", "Pe Po Ra Ri", "Ru Re Ro Ta", "Ti Tu Te To", "Na Ni Nu Ne", "No Ya Yi Yu",
  "Ye Yo Bha Bhi", "Bhu Dha Pha Dha", "Bhe Bho Ja Ji", "Khi Khu Khe Kho", "Ga Gi Gu Ge", "Go Sa Si Su", "Se So Da Di", "Du Tha Jha Nya", "De Do Cha Chi",
].map((r) => r.split(" "));
const VARIANT: Record<string, string> = { "5.3": "or Na", "21.0": "or Ju", "21.1": "or Je", "21.2": "or Jo", "21.3": "or Gha" };

export function Shatapada({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const pada = (lon: number) => { const n = nakshatraOf(lon); return { k: n.index, p: n.pada - 1 }; };
  const mo = pada(planet(c, "Mo").lon);
  const la = c.timeKnown ? pada(c.ascendant) : null;
  const at = new Map<string, PlanetId[]>();
  VEDIC_PLANETS.forEach((id) => { const q = pada(planet(c, id).lon); const key = `${q.k}.${q.p}`; at.set(key, [...(at.get(key) ?? []), id]); });
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Shatapada Chakra · 108 pada syllables" bodyClass="p-2 overflow-x-auto">
        <table className="w-full border-collapse text-[12px] text-[var(--st-ink)]">
          <caption className="sr-only">Shatapada chakra</caption>
          <thead><tr><th className="px-2 py-1 text-left text-[11px] uppercase opacity-60">Nakshatra</th>{[1, 2, 3, 4].map((p) => <th key={p} className="px-2 py-1 text-left text-[11px] uppercase opacity-60">Pada {p}</th>)}</tr></thead>
          <tbody>
            {SHATAPADA.map((row, k) => (
              <tr key={k} className="border-t border-[var(--st-line)]/60">
                <td className="whitespace-nowrap px-2 py-1 font-semibold">{NAKSHATRAS[k]}</td>
                {row.map((syl, p) => {
                  const key = `${k}.${p}`, isMo = mo.k === k && mo.p === p, isLa = la?.k === k && la.p === p;
                  return (
                    <td key={p} className={cn("px-2 py-1", isMo ? "bg-[var(--st-accent)] font-bold text-white" : isLa && "bg-[var(--st-head)] font-bold")}>
                      {syl}{VARIANT[key] && <span className="ml-1 text-[10px] opacity-60">{VARIANT[key]}</span>}
                      {!isMo && <Marks n={at.get(key)} prefs={prefs} className="ml-1.5" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Pane>
      <Side title="Name syllable">
        <p>Moon in <b>{NAKSHATRAS[mo.k]} pada {mo.p + 1}</b> → traditional first syllable <b className="text-[var(--st-accent)]">{SHATAPADA[mo.k][mo.p]}</b>{VARIANT[`${mo.k}.${mo.p}`] ? ` (${VARIANT[`${mo.k}.${mo.p}`]})` : ""}.</p>
        <p>Lagna pada: <b>{la ? `${NAKSHATRAS[la.k]} ${la.p + 1} · ${SHATAPADA[la.k][la.p]}` : "needs birth time"}</b> (shaded).</p>
        <p>Natal planets are marked in the pada they occupy.</p>
        <Method>Method: the Avakahada / Shatapada table of 108 syllables, one per nakshatra pada of 3°20′, used for the naming (namakarana) syllable and in Nadi and Ashtakoota work. Texts differ for Ardra pada 4 and the four Shravana padas; both readings are shown.</Method>
      </Side>
    </div>
  );
}

/* ───────── Trinadi ───────── */
const TRINADI: { name: string; dosha: string; naks: string[] }[] = [
  { name: "Adi (Vata)", dosha: "Vata", naks: ["Ashwini", "Ardra", "Punarvasu", "Uttara Phalguni", "Hasta", "Jyeshtha", "Mula", "Shatabhisha", "Purva Bhadrapada"] },
  { name: "Madhya (Pitta)", dosha: "Pitta", naks: ["Bharani", "Mrigashira", "Pushya", "Purva Phalguni", "Chitra", "Anuradha", "Purva Ashadha", "Dhanishta", "Uttara Bhadrapada"] },
  { name: "Antya (Kapha)", dosha: "Kapha", naks: ["Krittika", "Rohini", "Ashlesha", "Magha", "Swati", "Vishakha", "Uttara Ashadha", "Shravana", "Revati"] },
];
export function Trinadi({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const { nat, trn } = useMaps(c, false);
  const moK = nakshatraOf(planet(c, "Mo").lon).index;
  const laK = c.timeKnown ? nakshatraOf(c.ascendant).index : -1;
  const moN = TRINADI.find((n) => n.naks.includes(NAKSHATRAS[moK]))!;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Trinadi Chakra · three nadis" bodyClass="p-2">
        <div className="grid grid-cols-3 gap-px overflow-hidden rounded border border-[var(--st-line)] bg-[var(--st-line)] text-[12px] text-[var(--st-ink)]">
          {TRINADI.map((n) => <div key={n.name} className="bg-[var(--st-head)] px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide">{n.name}</div>)}
          {Array.from({ length: 9 }, (_, r) => TRINADI.map((n) => {
            const k = idx27(n.naks[r]);
            return (
              <div key={n.name + r} className={cn("min-h-[44px] px-2 py-1.5", k === moK ? "bg-[var(--st-accent)] text-white" : k === laK ? "bg-[var(--st-head)]" : "bg-[var(--st-pane)]")}>
                <span className="block font-semibold">{short(n.naks[r])}{k === laK && <span className="ml-1 text-[10px] opacity-70">Lagna</span>}</span>
                <Marks n={nat.get(k)} t={trn.get(k)} prefs={prefs} className={k === moK ? "[&_span]:text-white/85" : ""} />
              </div>
            );
          }))}
        </div>
        <p className="mt-2 text-[11px] text-[var(--st-ink)]/65">Rows snake through the zodiac: each nadi takes every third nakshatra in a 1-2-3-3-2-1 pattern. {LEGEND}</p>
      </Pane>
      <Side title="Your nadi">
        <p>Janma nakshatra <b>{NAKSHATRAS[moK]}</b> → <b className="text-[var(--st-accent)]">{moN.name}</b> nadi.</p>
        <p>In marriage matching (Ashtakoota) the same nadi for both partners is <b>Nadi dosha</b>, the 8-point koota; different nadis score full points.</p>
        <Method>Method: the standard three-nadi division of the 27 nakshatras used in Ashtakoota (Muhurta Chintamani). Exceptions that cancel Nadi dosha vary by text and are not applied here.</Method>
      </Side>
    </div>
  );
}

/* ───────── Sapta Nadi ───────── */
const SAPTA: { name: string; lord: PlanetId; wet: boolean | null; naks: string[] }[] = [
  { name: "Chanda", lord: "Sa", wet: false, naks: ["Krittika", "Vishakha", "Anuradha", "Bharani"] },
  { name: "Vayu", lord: "Su", wet: false, naks: ["Rohini", "Swati", "Jyeshtha", "Ashwini"] },
  { name: "Dahana", lord: "Ma", wet: false, naks: ["Mrigashira", "Chitra", "Mula", "Revati"] },
  { name: "Saumya", lord: "Ju", wet: null, naks: ["Ardra", "Hasta", "Purva Ashadha", "Uttara Bhadrapada"] },
  { name: "Neera", lord: "Ve", wet: true, naks: ["Punarvasu", "Uttara Phalguni", "Uttara Ashadha", "Purva Bhadrapada"] },
  { name: "Jala", lord: "Me", wet: true, naks: ["Pushya", "Purva Phalguni", "Abhijit", "Shatabhisha"] },
  { name: "Amrita", lord: "Mo", wet: true, naks: ["Ashlesha", "Magha", "Shravana", "Dhanishta"] },
];
export function SaptaNadi({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const { trn, nat } = useMaps(c, true);
  const moonNow = SAPTA.find((n) => n.naks.some((x) => trn.get(idx28(x))?.includes("Mo")))!;
  const withMoon = moonNow.naks.flatMap((x) => (trn.get(idx28(x)) ?? []).filter((p) => p !== "Mo"));
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Sapta Nadi Chakra · seven nadis" bodyClass="p-2 overflow-x-auto">
        <table className="w-full border-collapse text-[12px] text-[var(--st-ink)]">
          <caption className="sr-only">Sapta Nadi chakra</caption>
          <thead><tr><th className="px-2 py-1 text-left text-[11px] uppercase opacity-60">Nadi</th><th className="px-2 py-1 text-left text-[11px] uppercase opacity-60">Lord</th><th className="px-2 py-1 text-left text-[11px] uppercase opacity-60" colSpan={4}>Nakshatras</th></tr></thead>
          <tbody>
            {SAPTA.map((n) => (
              <tr key={n.name} className={cn("border-t border-[var(--st-line)]/60", n === moonNow && "bg-[#c9a24a]/15")}>
                <td className="px-2 py-1.5 font-bold">{n.name}<span className="block text-[10px] font-semibold uppercase opacity-55">{n.wet === null ? "middle" : n.wet ? "wet (saumya)" : "dry (krura)"}</span></td>
                <td className="px-2 py-1.5">{PLANET_NAMES[n.lord]}</td>
                {n.naks.map((x) => { const k = idx28(x); return (
                  <td key={x} className="px-2 py-1.5 align-top"><span className="block">{short(x)}</span><Marks n={nat.get(k)} t={trn.get(k)} prefs={prefs} /></td>
                ); })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] text-[var(--st-ink)]/65">The 28 nakshatras (with Abhijit) snake through the seven nadis from Krittika. {LEGEND} The row holding today's Moon is shaded.</p>
      </Pane>
      <Side title="Today's Moon">
        <p>The transiting Moon is in <b>{moonNow.name}</b> nadi{withMoon.length ? <> with <b>{withMoon.map((p) => PLANET_NAMES[p]).join(", ")}</b></> : ", alone"}.</p>
        <p>Rule (Narapati Jayacharya): when the Moon joins planets in the same nadi, the weather follows that nadi — wet nadis (Neera, Jala, Amrita) point to rain, dry ones (Chanda, Vayu, Dahana) to wind and heat.</p>
        <Method>Method: Sapta Nadi of Narapati-jaya-charya, a mundane (weather) chakra read from current transits; natal planets are shown for reference only. Krishi-Parashara swaps the Sun and Jupiter as lords; the nakshatra groups are the same.</Method>
      </Side>
    </div>
  );
}

/* ───────── Chandra Kalanala ───────── */
const zoneOf = (n: number) => [28, 1, 2, 7, 8, 9, 14, 15, 16, 21, 22, 23].includes(n) ? "trident" : [4, 5, 11, 12, 18, 19, 25, 26].includes(n) ? "inside" : "outside";
const ZONE_TXT = { trident: "On a trident — highly inauspicious; avoid starting important work.", inside: "Inside the circle — very auspicious; gain and success.", outside: "Outside the circle — average, mixed results." };
export function ChandraKalanala({ c }: { c: ChartData }) {
  const tr = useTransit(c);
  const start = nak28(planet(tr, "Mo").lon);
  const janma = nak28(planet(c, "Mo").lon);
  const posOf = (k: number) => ((k - start + 28) % 28) + 1;
  const jp = posOf(janma), jz = zoneOf(jp);
  const C = 290, R = 165;
  const radius = (n: number) => zoneOf(n) === "inside" ? 128 : zoneOf(n) === "outside" ? 205 : 248;
  const ang = (n: number) => -Math.PI / 2 + ((n - 1) * 2 * Math.PI) / 28;
  // Inside pairs (4-5, 11-12, …) are spread half a step apart so they don't overlap on the smaller ring.
  const slotAng = (n: number) => ang(n) + (zoneOf(n) === "inside" ? (n % 7 === 4 ? -0.5 : 0.5) * (Math.PI / 14) : 0);
  const prashna = [8, 15, 22].includes(((janma - start + 28) % 28) + 1);
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title={`Chandra Kalanala · Moon now in ${NAK28[start]}`} bodyClass="p-2">
        <div className="relative mx-auto w-full max-w-[600px]">
          <svg viewBox="0 0 580 580" className="block w-full" role="img" aria-label="Chandra Kalanala chakra">
            <circle cx={C} cy={C} r={R} fill="var(--st-pane)" stroke="var(--st-ink)" strokeOpacity="0.35" strokeWidth="1.5" />
            {[1, 8, 15, 22].map((n) => {
              const a = ang(n), ux = Math.cos(a), uy = Math.sin(a);
              const P = (an: number, r: number) => `${C + r * Math.cos(an)},${C + r * Math.sin(an)}`;
              const l = ang(n - 1), rt = ang(n + 1);
              return (
                <g key={n} stroke="var(--st-accent)" strokeWidth="2" fill="none" strokeLinecap="round">
                  <line x1={C + R * ux} y1={C + R * uy} x2={C + 214 * ux} y2={C + 214 * uy} />
                  <path d={`M${P(l, 226)} Q${P(a, 200)} ${P(rt, 226)}`} />
                </g>
              );
            })}
            {Array.from({ length: 28 }, (_, i) => {
              const n = i + 1, k = (start + i) % 28, z = zoneOf(n), r = radius(n), a = slotAng(n);
              const x = C + r * Math.cos(a), y = C + r * Math.sin(a);
              const isJ = k === janma;
              return (
                <g key={n}>
                  <circle cx={x} cy={y} r={isJ ? 22 : 18} fill={isJ ? "var(--st-accent)" : z === "inside" ? "#2f8f6f" : z === "trident" ? "#8a2d2d" : "var(--st-head)"} fillOpacity={isJ ? 1 : z === "outside" ? 1 : 0.18} stroke="var(--st-line)" />
                  <text x={x} y={y - 3} textAnchor="middle" fontSize="10" fontWeight="700" fill={isJ ? "#fff" : "var(--st-ink)"}>{n}</text>
                  <text x={x} y={y + 9} textAnchor="middle" fontSize="8" fill={isJ ? "#fff" : "var(--st-ink)"} opacity="0.85">{short(NAK28[k]).slice(0, 8)}</text>
                </g>
              );
            })}
            <text x={C} y={C - 6} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--st-ink)">Chandra Kalanala</text>
            <text x={C} y={C + 14} textAnchor="middle" fontSize="11" fill="var(--st-ink)" opacity="0.7">1 = today's Moon nakshatra</text>
          </svg>
          <BrandWatermark size={50} />
        </div>
        <p className="mt-1 text-center text-[11px] text-[var(--st-ink)]/65">Clockwise from the upright trident. Red tint = trident, green tint = inside the circle, plain = outside. Your Janma nakshatra is filled.</p>
      </Pane>
      <Side title="Reading for today">
        <p>Your Janma nakshatra <b>{NAK28[janma]}</b> is at position <b>{jp}</b>.</p>
        <p className="font-semibold">{ZONE_TXT[jz]}</p>
        {prashna && <p>The Moon's nakshatra is 8th, 15th or 22nd from your Janma nakshatra — in prashna the answer is traditionally "no".</p>}
        <Method>Method: Chandra Kalanala as given in Jataka Bharanam — the transiting Moon's nakshatra is placed on the centre prong of the upright trident and the 28 nakshatras (with Abhijit) follow clockwise: tridents 28-1-2, 7-8-9, 14-15-16, 21-22-23; inside 4, 5, 11, 12, 18, 19, 25, 26; the rest outside. Results show within about three days.</Method>
      </Side>
    </div>
  );
}

/* ───────── Kurma (Brihat Samhita 14) ───────── */
const KURMA: { dir: string; naks: string[] }[] = [
  { dir: "North-east", naks: ["Revati", "Ashwini", "Bharani"] }, { dir: "East", naks: ["Ardra", "Punarvasu", "Pushya"] }, { dir: "South-east", naks: ["Ashlesha", "Magha", "Purva Phalguni"] },
  { dir: "North", naks: ["Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada"] }, { dir: "Centre (Madhyadesha)", naks: ["Krittika", "Rohini", "Mrigashira"] }, { dir: "South", naks: ["Uttara Phalguni", "Hasta", "Chitra"] },
  { dir: "North-west", naks: ["Uttara Ashadha", "Shravana", "Dhanishta"] }, { dir: "West", naks: ["Jyeshtha", "Mula", "Purva Ashadha"] }, { dir: "South-west", naks: ["Swati", "Vishakha", "Anuradha"] },
];
const MALEFIC: PlanetId[] = ["Su", "Ma", "Sa", "Ra", "Ke"];
export function Kurma({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const { nat, trn } = useMaps(c, false);
  const moK = nakshatraOf(planet(c, "Mo").lon).index;
  const hit = KURMA.filter((d) => d.naks.some((x) => (trn.get(idx27(x)) ?? []).some((p) => MALEFIC.includes(p))));
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Kurma Chakra · the tortoise of nine divisions" bodyClass="p-2">
        <div className="relative mx-auto grid aspect-square max-w-[560px] grid-cols-3 gap-px rounded border border-[var(--st-line)] bg-[var(--st-line)] text-[var(--st-ink)]">
          {KURMA.map((d, i) => {
            const bad = hit.includes(d), mine = d.naks.includes(NAKSHATRAS[moK]);
            return (
              <div key={d.dir} className={cn("flex flex-col gap-1 p-2", i === 4 ? "bg-[var(--st-head)]" : "bg-[var(--st-pane)]", bad && "bg-[#8a2d2d]/[0.07]", mine && "ring-2 ring-inset ring-[var(--st-accent)]")}>
                <span className="text-[10.5px] font-bold uppercase tracking-wide opacity-70">{d.dir}</span>
                {d.naks.map((x) => { const k = idx27(x); return (
                  <span key={x} className="flex flex-wrap items-baseline gap-x-1.5 text-[12px]"><span className={cn("font-semibold", k === moK && "text-[var(--st-accent)]")}>{short(x)}</span><Marks n={nat.get(k)} t={trn.get(k)} prefs={prefs} /></span>
                ); })}
              </div>
            );
          })}
          <BrandWatermark size={44} />
        </div>
        <p className="mt-2 text-center text-[11px] text-[var(--st-ink)]/65">East at the top. {LEGEND} Tinted divisions hold a malefic transit; the ringed one holds your Janma nakshatra.</p>
      </Pane>
      <Side title="Divisions under strain">
        <p>{hit.length ? <>Malefic transits now fall in: <b>{hit.map((d) => d.dir).join(", ")}</b>.</> : "No malefic is transiting these nakshatras right now."}</p>
        <p>Your Janma nakshatra lies in the <b>{KURMA.find((d) => d.naks.includes(NAKSHATRAS[moK]))!.dir}</b> division.</p>
        <Method>Method: Kurma Vibhaga of Brihat Samhita ch. 14 — the land is pictured as a tortoise in nine parts, three nakshatras each, starting with Krittika in the centre. Varahamihira reads it for regions: the lands of a division afflicted by malefics suffer, those with benefics prosper. It is a mundane chakra; the personal line above is for orientation only.</Method>
      </Side>
    </div>
  );
}

/* ───────── Kakshya ───────── */
const KAKSHYA_LORDS: (PlanetId | "La")[] = ["Sa", "Ju", "Ma", "Su", "Ve", "Me", "Mo", "La"];
export function Kakshya({ c }: { c: ChartData }) {
  const tr = useTransit(c);
  const rows = SEVEN_PLANETS.map((id) => {
    const p = planet(tr, id), sign = signOf(p.lon), within = p.lon - sign * 30;
    const k = Math.min(7, Math.floor(within / 3.75)), lord = KAKSHYA_LORDS[k];
    return { id, sign, within, k, lord, bindu: binduFrom(c, id, lord, sign) };
  });
  const fmt = (d: number) => `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, "0")}′`;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Kakshya Chakra · transits through the eight kakshyas" bodyClass="p-2 overflow-x-auto">
        <table className="w-full border-collapse text-[12.5px] text-[var(--st-ink)]">
          <caption className="sr-only">Kakshya of each transiting planet</caption>
          <thead><tr>{["Planet", "Transit", "Kakshya", "Lord", "Bindu in natal BAV"].map((h) => <th key={h} className="px-2 py-1 text-left text-[11px] uppercase opacity-60">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-[var(--st-line)]/60">
                <td className="px-2 py-1.5 font-bold">{PLANET_NAMES[r.id]}</td>
                <td className="px-2 py-1.5">{SIGNS[r.sign]} {fmt(r.within)}</td>
                <td className="px-2 py-1.5">{r.k + 1} <span className="opacity-55">({fmt(r.k * 3.75)}–{fmt((r.k + 1) * 3.75)})</span></td>
                <td className="px-2 py-1.5">{r.lord === "La" ? "Lagna" : PLANET_NAMES[r.lord]}</td>
                <td className="px-2 py-1.5">{r.lord === "La" && !c.timeKnown ? <span className="opacity-60">needs birth time</span> : r.bindu ? <span className="font-bold text-teal">Yes · favourable</span> : <span className="font-semibold text-[var(--st-accent)]">No · weak</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 grid grid-cols-8 gap-px overflow-hidden rounded border border-[var(--st-line)] bg-[var(--st-line)] text-center text-[10.5px] text-[var(--st-ink)]">
          {KAKSHYA_LORDS.map((l, i) => <div key={l} className="bg-[var(--st-pane)] px-1 py-1"><b className="block">{i + 1}</b>{l === "La" ? "Lagna" : PLANET_NAMES[l]}</div>)}
        </div>
      </Pane>
      <Side title="How to read it">
        <p>A transiting planet gives its good results only while it moves through a kakshya whose lord placed a bindu in that planet's own Ashtakavarga for that sign.</p>
        <p>Favourable now: <b>{rows.filter((r) => r.bindu).map((r) => PLANET_NAMES[r.id]).join(", ") || "none"}</b>.</p>
        <Method>Method: each sign is split into eight kakshyas of 3°45′ ruled in order by Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon and the Lagna (BPHS, Ashtakavarga chapters). Bindus come from the natal Bhinnashtakavarga shown in the Ashtakavarga tab; Rahu and Ketu have no Ashtakavarga.</Method>
      </Side>
    </div>
  );
}

/* ───────── Nakshatra Dik ───────── */
const DIK = [
  { dir: "East", from: 2 }, { dir: "South", from: 9 }, { dir: "West", from: 16 }, { dir: "North", from: 23 },
];
export function NakshatraDik({ c, prefs }: { c: ChartData; prefs: StudioPrefs }) {
  const { nat, trn, tr } = useMaps(c, true);
  const janma = nak28(planet(c, "Mo").lon), today = nak28(planet(tr, "Mo").lon);
  const dirOf = (k: number) => DIK.find((d) => ((k - d.from + 28) % 28) < 7)!.dir;
  return (
    <div className="grid gap-2.5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Pane title="Nakshatra Dik Chakra · four directions" bodyClass="p-2">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded border border-[var(--st-line)] bg-[var(--st-line)] text-[12px] text-[var(--st-ink)] md:grid-cols-4">
          {DIK.map((d) => (
            <div key={d.dir} className="bg-[var(--st-pane)]">
              <div className="bg-[var(--st-head)] px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide">{d.dir}</div>
              {Array.from({ length: 7 }, (_, i) => { const k = (d.from + i) % 28; return (
                <div key={k} className={cn("border-t border-[var(--st-line)]/50 px-2 py-1.5", k === janma && "bg-[var(--st-accent)] text-white", k === today && k !== janma && "bg-[#c9a24a]/20")}>
                  <span className="block font-semibold">{short(NAK28[k])}</span>
                  <Marks n={nat.get(k)} t={trn.get(k)} prefs={prefs} className={k === janma ? "[&_span]:text-white/85" : ""} />
                </div>
              ); })}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-[var(--st-ink)]/65">Filled = your Janma nakshatra, gold tint = today's Moon. {LEGEND}</p>
      </Pane>
      <Side title="Directions">
        <p>Janma nakshatra <b>{NAK28[janma]}</b> belongs to the <b>{dirOf(janma)}</b>.</p>
        <p>Today's Moon in <b>{NAK28[today]}</b> rules the <b>{dirOf(today)}</b>.</p>
        <Method>Method: the 28 nakshatras in four groups of seven, starting with Krittika in the East — the same grouping as the outer border of the Sarvatobhadra Chakra. Muhurta texts use it to relate a nakshatra to a direction for travel and to direction-wise vedha.</Method>
      </Side>
    </div>
  );
}
