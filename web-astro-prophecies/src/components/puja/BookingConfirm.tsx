import { Copy, Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { ADMIN_EMAIL, ADMIN_WHATSAPP } from "@/data/contact";
import { inr, keyToDay, longDate, type PujaBooking } from "@/lib/puja";
import { cn } from "@/lib/utils";

const KIND: Record<PujaBooking["type"], string> = { puja: "Puja booking", chadhava: "Chadhava offering", pandit: "Pandit at home" };

/** Plain-text booking summary used for WhatsApp, email and copy. */
export function bookingText(b: PujaBooking) {
  const day = b.date && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? longDate(keyToDay(b.date)) : undefined;
  return [
    `Astro Prophecies · ${KIND[b.type]} request`,
    `Reference: ${b.id}`,
    `${b.title}`,
    day && `Date: ${day}`,
    b.people.length > 0 && `Sankalp: ${b.people.map((x) => `${x.name} (${x.gotra})`).join(", ")}`,
    ...b.lines,
    b.wish && `Note: ${b.wish}`,
    b.gift && `Gift for: ${b.gift.to}${b.gift.note ? ` (${b.gift.note})` : ""}`,
    b.address && `Address: ${b.address}`,
    `${b.type === "pandit" ? "From" : "Indicative total"}: ${inr(b.total)}`,
    `Name: ${b.contact.name}`,
    `Phone: ${b.contact.phone}`,
    b.contact.email && `Email: ${b.contact.email}`,
    "No payment made. Awaiting confirmation.",
  ].filter(Boolean).join("\n");
}

/** Digits for wa.me. A bare 10-digit number is taken as Indian (+91). */
export function waDigits(phone: string) {
  const d = phone.replace(/\D/g, "").replace(/^0+/, "");
  return d.length === 10 ? "91" + d : d;
}
const wa = (to: string, text: string) => `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
const mail = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export function BookingConfirm({ b, compact }: { b: PujaBooking; compact?: boolean }) {
  const text = bookingText(b);
  const subject = `${KIND[b.type]} ${b.id}`;
  const me = waDigits(b.contact.phone);
  const toUs = !!ADMIN_WHATSAPP || !!ADMIN_EMAIL;
  const btn = cn(compact ? "!px-3 !py-1.5 text-sm" : "");
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast.success("Booking details copied"); } catch { toast.error("Couldn't copy. Use Print instead."); }
  };

  const toAdmin = (
    <>
      {ADMIN_WHATSAPP && <a className={cn("btn-marigold", btn)} href={wa(ADMIN_WHATSAPP, text)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> Send to us on WhatsApp</a>}
      {ADMIN_EMAIL && <a className={cn("btn-outline-ember", btn)} href={mail(ADMIN_EMAIL, subject, text)}><Mail className="h-4 w-4" /> Email to us</a>}
    </>
  );
  const toSelf = (
    <>
      {me.length >= 10 && <a className={cn("btn-outline-ember", btn)} href={wa(me, text)} target="_blank" rel="noopener noreferrer"><Send className="h-4 w-4" /> WhatsApp me a copy</a>}
      {b.contact.email && <a className={cn("btn-outline-ember", btn)} href={mail(b.contact.email, subject, text)}><Mail className="h-4 w-4" /> Email me a copy</a>}
      <button onClick={copy} className={cn("btn-outline-ember", btn)}><Copy className="h-4 w-4" /> Copy details</button>
    </>
  );

  if (compact) return <>{toAdmin}{toSelf}</>;

  return (
    <div className="mt-6 rounded-2xl border border-[#F7B32B]/40 bg-[#FFF6E6] p-5" data-testid="booking-confirm">
      <h2 className="font-display text-2xl font-semibold">Send your confirmation</h2>
      <p className="mt-1 text-sm text-[#3B1408]/70">
        Each button opens your own WhatsApp or email with the booking already written. Nothing is sent until you press send there.
      </p>
      {toUs ? (
        <>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#B3261E]">1 · To our team</p>
          <div className="mt-2 flex flex-wrap gap-3">{toAdmin}</div>
        </>
      ) : (
        <p className="mt-4 rounded-xl bg-[#F7B32B]/12 p-3 text-xs text-[#5A1D0A]/80">Our booking WhatsApp number and email will appear here once published.</p>
      )}
      <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#B3261E]">{toUs ? "2 · " : ""}A copy for you</p>
      <div className="mt-2 flex flex-wrap gap-3">{toSelf}</div>
    </div>
  );
}
