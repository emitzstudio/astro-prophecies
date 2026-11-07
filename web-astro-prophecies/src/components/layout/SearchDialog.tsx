import { useNavigate } from "react-router-dom";
import { REALMS } from "@/data/realms";
import { FAMOUS } from "@/data/famous";
import { NATIONS } from "@/data/nations";
import { PARTIES } from "@/data/parties";
import { ARTICLES } from "@/data/learn";
import { LIBRARY } from "@/data/library";
import { SUBJECTS, subjectHref } from "@/data/shelves";
import { COURSES } from "@/data/university";
import { CALCULATORS } from "@/data/calculators";
import { CHAKRAS, chakraHref, chakraLabel } from "@/data/chakras";
import { RealmIcon } from "@/components/RealmIcon";
import { isLocked as isHardLocked } from "@/config/locked";
import { isAdminOnly } from "@/config/access";
import { useIsAdmin } from "@/components/RequireAdmin";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

export function SearchDialog({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  const admin = useIsAdmin();
  const isLocked = (p: string) => isHardLocked(p) || (isAdminOnly(p) && !admin);
  const nav = useNavigate();
  const go = (p: string) => { setOpen(false); nav(p); };
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search realms, tools, people, guides…" />
      <CommandList>
        <CommandEmpty>Nothing found.</CommandEmpty>
        <CommandGroup heading="Calculators">
          <CommandItem onSelect={() => go("/calculators")}><RealmIcon name="compass" className="mr-2 h-4 w-4 text-gold" /> All calculators</CommandItem>
          {CALCULATORS.map((c) => (
            <CommandItem key={c.slug} value={`${c.name} calculator ${c.blurb}`} onSelect={() => go(`/calculators/${c.slug}`)}>
              <RealmIcon name={c.icon} className="mr-2 h-4 w-4 text-gold" /> {c.name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Chakras">
          <CommandItem value="chakras all classical" onSelect={() => go("/chakras")}><RealmIcon name="orbit" className="mr-2 h-4 w-4 text-gold" /> All chakras</CommandItem>
          {CHAKRAS.map((c) => (
            <CommandItem key={c.slug} value={`${chakraLabel(c)} ${c.studio ? "drawn" : "not drawn"}`} onSelect={() => go(chakraHref(c))}>
              {chakraLabel(c)}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Free Tools">
          {[
            ["Free Kundli", "/software/astrology"], ["Kundli Matching", "/software/matching"], ["Today's Panchang", "/panchang"],
            ["Numerology calculator", "/software/numerology"], ["Tarot readings", "/tarot"], ["Card of the Day", "/tarot/read/daily"], ["Tarot card meanings", "/tarot/cards"], ["Learn tarot", "/tarot/learn"], ["Remedies Centre", "/remedies"],
            ["Japa Counter", "/remedies#japa"], ["Western natal chart", "/software/western"], ["BaZi Four Pillars", "/software/chinese"], ["Graphology (handwriting)", "/software/graphology"], ["Palmistry (palm reading)", "/software/palmistry"],
            ["KP chart", "/software/kp"], ["Prashna chart (now)", "/software/prashna"], ["My saved charts", "/account"],
            ["Gemstone finder", "/shop/tools/gemstone"], ["Rudraksha calculator", "/shop/tools/rudraksha"], ["Shop cart", "/shop/cart"], ["My orders", "/shop/orders"],
            ["Custom yantra builder (B2B)", "/business/yantra"], ["Retailer bulk pricing", "/business/retailers"], ["Enroll as an Astrologer", "/astrologers/enroll"],
          ].filter(([, p]) => !isLocked(p)).map(([l, p]) => <CommandItem key={p} onSelect={() => go(p)}>{l}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Realms">
          {REALMS.filter((r) => !isLocked(r.path)).map((r) => (
            <CommandItem key={r.id} onSelect={() => go(r.path)}>
              <RealmIcon name={r.icon} className="mr-2 h-4 w-4 text-magenta" /> {r.name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Famous Charts">
          {FAMOUS.map((f) => <CommandItem key={f.slug} onSelect={() => go(`/famous/${f.slug}`)}>{f.name}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Countries, States & Parties">
          {NATIONS.filter((n) => n.kind !== "Political party").map((n) => <CommandItem key={n.slug} value={`${n.name} chart`} onSelect={() => go(`/nations/${n.slug}`)}>{n.name}</CommandItem>)}
          {PARTIES.map((n) => <CommandItem key={n.slug} value={`${n.name} party chart`} onSelect={() => go(`/parties/${n.slug}`)}>{n.name}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Student's Corner">
          <CommandItem onSelect={() => go("/university")}>University of Astro Prophecies — weekend courses</CommandItem>
          <CommandItem onSelect={() => go("/university/admissions")}>Admissions & fees</CommandItem>
          {COURSES.map((c) => <CommandItem key={c.slug} value={`${c.code} ${c.name}`} onSelect={() => go(`/university/course/${c.slug}`)}>{c.name}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Guides">
          {ARTICLES.map((a) => <CommandItem key={a.slug} onSelect={() => go(`/learn/${a.slug}`)}>{a.title}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Library">
          <CommandItem onSelect={() => go("/library")}>The Library (classic books)</CommandItem>
          {SUBJECTS.map((s) => <CommandItem key={s.slug} value={`library ${s.name} ${s.covers}`} onSelect={() => go(subjectHref(s))}>{s.name}</CommandItem>)}
          {SUBJECTS.flatMap((s) => s.systems.flatMap((x) => x.books.map((bk) => <CommandItem key={`${s.slug}-${bk.title}`} value={`${bk.title} ${bk.author}`} onSelect={() => go(subjectHref(s))}>{bk.title} — {bk.author}</CommandItem>)))}
          {LIBRARY.map((b) => <CommandItem key={b.slug} value={`${b.title} ${b.author}`} onSelect={() => go(`/library/${b.slug}`)}>{b.title} — {b.author}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Legal & Trust">
          <CommandItem onSelect={() => go("/legal")}>Legal & Trust Centre</CommandItem>
          <CommandItem onSelect={() => go("/legal/disclaimer")}>Disclaimer</CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
