import { Link } from "react-router-dom";
import { REALMS, SHORT_DISCLAIMER } from "@/data/realms";
import { LockedText } from "@/components/Locked";
import { isLocked as isHardLocked } from "@/config/locked";
import { isAdminOnly } from "@/config/access";
import { useIsAdmin } from "@/components/RequireAdmin";
import { Logo } from "./SiteHeader";
import { Sparkle } from "@/components/ornaments";

const LEGAL = [
  ["Disclaimer", "/legal/disclaimer"], ["Terms of use", "/legal/terms"], ["Privacy", "/legal/privacy"],
  ["Refunds", "/legal/refunds"], ["Grievance", "/legal/grievance"], ["Famous charts policy", "/legal/famous-charts"],
  ["Remedy ethics", "/legal/remedy-ethics"], ["How we calculate", "/learn/methodology"],
];

export function SiteFooter({ hideDisclaimer = false }: { hideDisclaimer?: boolean }) {
  const admin = useIsAdmin();
  const isLocked = (p: string) => isHardLocked(p) || (isAdminOnly(p) && !admin);
  return (
    <footer className="band-cosmic">
      <div className="relative mx-auto max-w-[1320px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <div className="w-fit select-none"><Logo light /></div>
            <h2 className="eyebrow mt-5 text-gold-soft">Who we are</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-cream/80">Astro Prophecies is a home for the occult sciences, old and practical. We offer astrology consultations with vetted astrologers and AI-assisted readings, free charts and tools across Vedic, KP, Western, Chinese and other traditions, structured courses for students of jyotisha and tarot, and a reading library of classic texts. Alongside this we craft and supply the things the practice needs — certified gemstones, rudraksha, yantras, puja samagri and books — from a single mala for your home to wholesale orders for temples, retailers and astrologers.</p>
            {!hideDisclaimer && <p className="mt-4 max-w-sm text-xs leading-relaxed text-cream/65">{SHORT_DISCLAIMER}</p>}
            <p className="mt-4 text-xs text-cream/60">Calculations by a deterministic astronomical engine. No AI-generated predictions.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <h2 className="eyebrow mb-3 text-gold-soft">Traditions</h2>
              <ul className="space-y-1.5 text-sm">
                {REALMS.filter((r) => r.group === "Traditions").map((r) => <li key={r.id}><Link className="text-cream/85 hover:text-gold-soft" to={r.path}>{r.name}</Link></li>)}
              </ul>
            </div>
            <div>
              <h2 className="eyebrow mb-3 text-gold-soft">Tools & services</h2>
              <ul className="space-y-1.5 text-sm">
                {REALMS.filter((r) => r.group !== "Traditions").map((r) => <li key={r.id}>{isLocked(r.path) ? <LockedText className="text-cream/85">{r.name}</LockedText> : <Link className="text-cream/85 hover:text-gold-soft" to={r.path}>{r.name}</Link>}</li>)}
                <li><Link className="text-cream/85 hover:text-gold-soft" to="/account">My charts</Link></li>
                {admin && <li><Link className="text-gold-soft hover:text-cream" to="/admin/usage">Usage log</Link></li>}
              </ul>
            </div>
            <div>
              <h2 className="eyebrow mb-3 text-gold-soft">Legal & Trust</h2>
              <ul className="space-y-1.5 text-sm">
                {LEGAL.map(([l, p]) => <li key={p}><Link className="text-cream/85 hover:text-gold-soft" to={p}>{l}</Link></li>)}
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center gap-3 border-t border-gold/25 pt-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cream/70">© {new Date().getFullYear()} Astro Prophecies · Made in India, for the world</span>
          <Sparkle size={18} />
          <span className="font-display text-base italic text-gold-soft/90 sm:text-right">Ancient sciences, read with care. <span className="not-italic font-sans text-[11px] text-cream/50">· 18+ for paid services</span></span>
        </div>
      </div>
      {/* Giant faded wordmark, shown in full. */}
      <div aria-hidden className="pointer-events-none relative select-none overflow-hidden [container-type:inline-size]">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
        <p className="footer-wordmark mx-auto whitespace-nowrap text-center font-display font-semibold leading-[1] tracking-[-0.035em]">Astro Prophecies</p>
      </div>
    </footer>
  );
}

export function DisclaimerStrip({ text, cosmic = false }: { text?: string; cosmic?: boolean }) {
  return (
    <div className={cosmic ? "band-cosmic" : "band-cream border-t border-gold/30"}>
      <div className="mx-auto flex max-w-[1320px] items-center gap-4 px-4 py-5 sm:px-6">
        <div className="hidden h-px flex-1 bg-gold/50 xl:block" />
        <p className={`max-w-none text-center min-w-0 text-balance text-[13px] sm:text-sm ${cosmic ? "text-cream/85" : "text-plum/80"}`}>
          {text ?? "Astro Prophecies offers guidance based on traditional belief systems. Knowledge from the shastras, directional only; no claim that events will happen as written."}{" "}
          <Link to="/legal/disclaimer" className={`whitespace-nowrap font-semibold underline underline-offset-2 ${cosmic ? "text-gold-soft" : "text-teal-deep"}`}>Read the disclaimer →</Link>
        </p>
        <div className="hidden h-px flex-1 bg-gold/50 xl:block" />
      </div>
    </div>
  );
}
