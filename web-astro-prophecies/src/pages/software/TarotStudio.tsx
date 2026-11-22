import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Sparkles, Library, Sun, BookOpen, Cake, GraduationCap, LayoutGrid, Shuffle, Eye, Save, X, Printer, RotateCcw, Trash2, Copy } from "lucide-react";
import { SoftwareShell, ToolBtn, ToolSep, ToolSelect, useShellTab, HelpDialog, type ShellMenu } from "@/components/studio/SoftwareShell";
import { Pane, DataTable } from "@/components/studio/ui";
import { APP_THEMES, FIELD, BTN, BTN_GHOST, Field, NumTile, Tone, MethodNote, Meter, P, H3 } from "@/components/studio/kit";
import { CardBack, CardFace, useTarotSettings, type BackId } from "@/components/tarot/TarotParts";
import { useLocalState } from "@/lib/storage";
import { useVaultList } from "@/hooks/useAccount";
import {
  DECK, CARD_BY_ID, READINGS, READING_BY_ID, SUITS, ROMAN, MAJOR_NAMES, TOPICS, TIPS, poolFor, shuffleCards, coinFlip, randomInt,
  interpret, encodeDraw, decodeDraw, type Drawn, type Reading, type TarotCard, type Suit,
} from "@/lib/tarot";
import { cn } from "@/lib/utils";
import { disclaim } from "@/config/disclaimer";

const TABS = [
  { id: "table", label: "Reading Table", icon: Sparkles },
  { id: "daily", label: "Daily Card", icon: Sun },
  { id: "library", label: "Card Library", icon: Library },
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "birth", label: "Birth Cards", icon: Cake },
  { id: "spreads", label: "Spreads Guide", icon: LayoutGrid },
  { id: "quiz", label: "Quiz", icon: GraduationCap },
] as const;
type TabId = (typeof TABS)[number]["id"];

interface JournalEntry { id: string; at: string; spread: string; question: string; draw: string; note: string }
const SUIT_EL: Record<Suit, string> = { Wands: "Fire", Cups: "Water", Swords: "Air", Pentacles: "Earth" };
const today = () => new Date().toISOString().slice(0, 10);

export default function TarotStudio() {
  const nav = useNavigate();
  const { tab, go } = useShellTab<TabId>(TABS, "table");
  const [settings, setSettings] = useTarotSettings();
  const [journal, setJournal] = useVaultList<JournalEntry>("tarot.journal", "Sign in with Google to keep a tarot journal. Entries are private to your account.");
  const [help, setHelp] = useState(false);
  const [spreadId, setSpreadId] = useState("three-card");
  const [nonce, setNonce] = useState(0);
  const back: BackId = settings.back === "midnight" ? "saffron" : settings.back;

  const save = (e: Omit<JournalEntry, "id" | "at">) => {
    setJournal((j) => { toast.success("Saved to your journal"); return [{ ...e, id: Math.random().toString(36).slice(2, 10), at: new Date().toISOString() }, ...j].slice(0, 200); });
  };

  let content: ReactNode;
  if (tab === "table") content = <TableTab key={nonce} spreadId={spreadId} setSpreadId={setSpreadId} reversals={settings.reversals} back={back} onSave={save} />;
  else if (tab === "daily") content = <DailyTab reversals={settings.reversals} back={back} onSave={save} />;
  else if (tab === "library") content = <LibraryTab />;
  else if (tab === "journal") content = <JournalTab journal={journal} setJournal={setJournal} />;
  else if (tab === "birth") content = <BirthTab />;
  else if (tab === "spreads") content = <SpreadsTab onUse={(id) => { setSpreadId(id); setNonce((n) => n + 1); go("table"); }} />;
  else content = <QuizTab />;

  const menus: ShellMenu[] = [
    { label: "File", items: [
      { label: "New reading", icon: Shuffle, onSelect: () => { setNonce((n) => n + 1); go("table"); } },
      { label: "Print", icon: Printer, onSelect: () => window.print() },
      "sep",
      { label: "Close software", icon: X, onSelect: () => nav("/software") },
    ] },
    { label: "Spreads", items: READINGS.map((r) => ({ label: `${r.name} (${r.positions.length})`, onSelect: () => { setSpreadId(r.id); setNonce((n) => n + 1); go("table"); } })) },
    { label: "Deck", items: [
      { label: settings.reversals ? "Turn reversals off" : "Turn reversals on", icon: RotateCcw, onSelect: () => setSettings({ ...settings, reversals: !settings.reversals }) },
      { label: settings.face === "classic" ? "Minimal card faces" : "Classic card art", onSelect: () => setSettings({ ...settings, face: settings.face === "classic" ? "minimal" : "classic" }) },
      { label: back === "emerald" ? "Saffron card back" : "Emerald card back", onSelect: () => setSettings({ ...settings, back: back === "emerald" ? "saffron" : "emerald" }) },
    ] },
    { label: "View", items: TABS.map((t) => ({ label: t.label, icon: t.icon, onSelect: () => go(t.id) })) },
    { label: "Help", items: [
      { label: "How to use Tarot Studio", onSelect: () => setHelp(true) },
      { label: "Tarot readings page", onSelect: () => nav("/tarot") },
      "sep",
      { label: "All software", onSelect: () => nav("/software") },
    ] },
  ];

  return (
    <SoftwareShell app="Tarot Studio" vars={APP_THEMES.tarot} dark menus={menus} tabs={TABS} tab={tab} onTab={(t) => go(t as TabId)}
      className="font-[Georgia,serif]"
      mark={<Sparkles className="h-6 w-6 rounded-full border border-[var(--st-title-ink)] p-1 text-[var(--st-title-ink)]" aria-hidden />}
      toolbar={<>
        <ToolBtn icon={Shuffle} label="New reading" onClick={() => { setNonce((n) => n + 1); go("table"); }} />
        <ToolBtn icon={Sun} label="Daily card" onClick={() => go("daily")} active={tab === "daily"} />
        <ToolBtn icon={BookOpen} label="Journal" onClick={() => go("journal")} active={tab === "journal"} />
        <ToolSep />
        <ToolSelect label="Spread" value={spreadId} onChange={(v) => { setSpreadId(v); setNonce((n) => n + 1); go("table"); }} options={READINGS.map((r) => ({ id: r.id, label: r.name }))} />
        <ToolSelect label="Reversals" value={settings.reversals ? "on" : "off"} onChange={(v) => setSettings({ ...settings, reversals: v === "on" })} options={[{ id: "off", label: "Upright only" }, { id: "on", label: "Allow reversed" }]} />
      </>}
      status={<><span>78-card Rider–Waite–Smith deck (1909 art, public domain)</span><span className="hidden sm:inline">· {journal.length} journal entries</span><span className="hidden md:inline">· Journal is private to your account</span></>}
      disclaimer={disclaim("Tarot is a tool for reflection, not prediction. It does not replace medical, legal, financial or psychological advice.")}
      dialogs={<HelpDialog open={help} onClose={() => setHelp(false)} title="How to use Tarot Studio" lines={[
        "Reading Table: choose a spread, hold your question in mind, shuffle, then pick cards from the fanned deck.",
        "Click each face-down card to turn it over. Select a turned card to read its meaning in that position.",
        "Save a reading to the Journal and add your own notes; look back to spot repeating cards.",
        "Daily Card gives one card per day. Birth Cards finds your life cards from your birth date.",
        "Card Library has all 78 meanings; Quiz helps you learn them.",
      ]} />}>
      {content}
    </SoftwareShell>
  );
}

/* ───────── Reading table ───────── */

function drawStats(d: Drawn[]) {
  const majors = d.filter((x) => x.card.arcana === "Major").length;
  const rev = d.filter((x) => x.reversed).length;
  const suits = SUITS.map((s) => ({ s, n: d.filter((x) => x.card.suit === s.id).length }));
  const nums = new Map<number, number>();
  d.filter((x) => x.card.arcana === "Minor" && x.card.number <= 10).forEach((x) => nums.set(x.card.number, (nums.get(x.card.number) ?? 0) + 1));
  const repeats = [...nums].filter(([, n]) => n > 1);
  return { majors, rev, suits, repeats };
}

function StatsPane({ drawn }: { drawn: Drawn[] }) {
  const st = drawStats(drawn);
  const top = [...st.suits].sort((a, b) => b.n - a.n)[0];
  return (
    <Pane title="Reading balance" bodyClass="space-y-2 p-3">
      <Meter label="Major Arcana" value={st.majors} max={drawn.length} right={`${st.majors}/${drawn.length}`} />
      {st.suits.map(({ s, n }) => <Meter key={s.id} label={`${s.id} · ${s.element}`} value={n} max={drawn.length} right={n} />)}
      <Meter label="Reversed" value={st.rev} max={drawn.length} right={st.rev} />
      <P className="pt-1">
        {st.majors / drawn.length >= 0.5 ? "Many Major Arcana: this is about big life themes more than day-to-day details. " : "Mostly Minor Arcana: the matter sits in everyday choices you can influence. "}
        {top && top.n > 1 && `${top.s.id} lead, so the emphasis is on ${top.s.domain}. `}
        {st.repeats.map(([n, c]) => `${c} cards share the number ${n}. `).join("")}
      </P>
    </Pane>
  );
}

function TableTab({ spreadId, setSpreadId, reversals, back, onSave }: { spreadId: string; setSpreadId: (id: string) => void; reversals: boolean; back: BackId; onSave: (e: Omit<JournalEntry, "id" | "at">) => void }) {
  const [settings] = useTarotSettings();
  const r = READING_BY_ID.get(spreadId) ?? READINGS[0];
  const [question, setQuestion] = useState("");
  const [deck, setDeck] = useState<TarotCard[] | null>(null);
  const [picked, setPicked] = useState<Drawn[]>([]);
  const [open, setOpen] = useState<boolean[]>([]);
  const [sel, setSel] = useState(0);
  const [note, setNote] = useState("");
  const done = picked.length === r.positions.length;

  const shuffle = () => { setDeck(shuffleCards(poolFor(r), 3)); setPicked([]); setOpen([]); setSel(0); };
  const pick = (c: TarotCard) => {
    if (done || picked.some((p) => p.card.id === c.id)) return;
    setPicked([...picked, { card: c, reversed: reversals && coinFlip() }]);
    setOpen([...open, false]);
  };
  const quickDeal = () => {
    const d = shuffleCards(poolFor(r), 3).slice(0, r.positions.length).map((card) => ({ card, reversed: reversals && coinFlip() }));
    setDeck([]); setPicked(d); setOpen(d.map(() => false)); setSel(0);
  };
  const flip = (i: number) => { setOpen(open.map((o, j) => (j === i ? true : o))); setSel(i); };

  const cur = picked[sel];
  const pos = r.positions[sel];
  const it = cur && open[sel] ? interpret(cur.card, cur.reversed, pos.facet) : null;

  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        <Pane wid="spread" title={`${r.name} · ${r.positions.length} card${r.positions.length > 1 ? "s" : ""}`} right={<span className="text-[11px] opacity-70">{r.pool === "major" ? "22 Major Arcana" : "Full 78-card deck"}</span>} bodyClass="space-y-3 p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <Field label="Your question (optional)"><input className={FIELD} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What do I need to understand about…" /></Field>
            <Field label="Spread"><select className={FIELD} value={spreadId} onChange={(e) => setSpreadId(e.target.value)}>{READINGS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={BTN} onClick={shuffle}><Shuffle className="h-4 w-4" /> Shuffle & fan the deck</button>
            <button className={BTN_GHOST} onClick={quickDeal}>Quick deal</button>
            {picked.length > 0 && <button className={BTN_GHOST} onClick={() => { setOpen(open.map(() => true)); }}><Eye className="h-4 w-4" /> Reveal all</button>}
            {done && open.every(Boolean) && <button className={BTN_GHOST} onClick={() => onSave({ spread: r.id, question, draw: encodeDraw(picked), note })}><Save className="h-4 w-4" /> Save to journal</button>}
          </div>
          {!deck && <P>{r.about[0]}</P>}
          {deck && deck.length > 0 && !done && (
            <div>
              <p className="mb-1 text-[12px] opacity-80">Choose {r.positions.length - picked.length} more card{r.positions.length - picked.length === 1 ? "" : "s"} — let your eye rest on the ones that stand out.</p>
              <div className="flex overflow-x-auto pb-2 pl-2 pt-3">
                {deck.map((c, i) => {
                  const taken = picked.some((p) => p.card.id === c.id);
                  return (
                    <button key={c.id} aria-label={`Card ${i + 1} of the fan`} onClick={() => pick(c)} disabled={taken}
                      className={cn("-ml-6 w-12 shrink-0 transition-transform duration-200 hover:-translate-y-3 focus-visible:-translate-y-3 sm:-ml-7 sm:w-14", taken && "invisible")}>
                      <CardBack design={back} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Pane>

        <Pane title="The spread" bodyClass="p-3">
          <div className={cn("grid gap-3", r.positions.length === 1 ? "grid-cols-1 justify-items-center" : r.positions.length <= 3 ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-5")}>
            {r.positions.map((p, i) => {
              const d = picked[i];
              return (
                <button key={i} onClick={() => (d ? (open[i] ? setSel(i) : flip(i)) : undefined)}
                  className={cn("flex w-full max-w-[150px] flex-col items-center gap-1 rounded p-1 text-center transition", sel === i && d && "bg-[var(--st-head)] ring-1 ring-[var(--st-accent)]")}>
                  <span className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--st-mauve)]">{i + 1}</span>
                  <div className="w-full [perspective:800px]">
                    {d ? (
                      <div className={cn("relative transition-transform duration-500 [transform-style:preserve-3d]", open[i] && "[transform:rotateY(180deg)]")}>
                        <div className="[backface-visibility:hidden]"><CardBack design={back} /></div>
                        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"><CardFace card={d.card} reversed={d.reversed} face={settings.face} className="text-[9px]" /></div>
                      </div>
                    ) : <div className="aspect-[120/200] w-full rounded-md border border-dashed border-[#B08FC0]/40 bg-[radial-gradient(ellipse_at_center,rgba(176,143,192,0.10),transparent_70%)]" />}
                  </div>
                  <span className="text-[11px] leading-tight opacity-90">{p.label}</span>
                  {d && open[i] && <span className="text-[10.5px] font-semibold text-[var(--st-accent)]">{d.card.name}{d.reversed ? " (rev.)" : ""}</span>}
                </button>
              );
            })}
          </div>
        </Pane>
      </div>

      <div className="space-y-3">
        <Pane wid="interpretation" title={pos ? `${sel + 1}. ${pos.label}` : "Interpretation"} bodyClass="space-y-2 p-3">
          {!it && <P>{picked.length ? "Click a face-down card to turn it over." : "Shuffle and choose your cards to begin."}</P>}
          {it && cur && (
            <>
              <H3>{cur.card.name}{cur.reversed ? " · reversed" : ""}</H3>
              <p className="text-[11px] italic opacity-70">{pos.hint}</p>
              {it.lead && <Tone tone={it.verdict === "yes" ? "good" : it.verdict === "no" ? "bad" : it.verdict ? "mixed" : "neutral"}>{it.lead}</Tone>}
              {it.paras.map((t, i) => <P key={i}>{t}</P>)}
              <p className="text-[11px] opacity-70">Keywords: {(cur.reversed ? cur.card.rkw : cur.card.kw).join(", ")}</p>
            </>
          )}
        </Pane>
        {done && open.every(Boolean) && (
          <>
            <StatsPane drawn={picked} />
            <Pane title="Your notes" bodyClass="p-3">
              <textarea className={cn(FIELD, "min-h-24")} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What stood out? How does it feel?" />
            </Pane>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── Daily ───────── */

function DailyTab({ reversals, back, onSave }: { reversals: boolean; back: BackId; onSave: (e: Omit<JournalEntry, "id" | "at">) => void }) {
  const [settings] = useTarotSettings();
  const [daily, setDaily] = useLocalState<{ date: string; draw: string } | null>("ap.tarot.studio.daily.v1", null);
  const d = daily?.date === today() ? decodeDraw(daily.draw)?.[0] : null;
  const draw = () => {
    const card = DECK[randomInt(22)];
    setDaily({ date: today(), draw: encodeDraw([{ card, reversed: reversals && coinFlip() }]) });
  };
  const it = d ? interpret(d.card, d.reversed, "daily") : null;
  return (
    <div className="grid gap-3 p-3 md:grid-cols-[240px_1fr]">
      <div className="mx-auto w-48 md:w-full">
        {d ? <CardFace card={d.card} reversed={d.reversed} face={settings.face} eager /> : (
          <button onClick={draw} aria-label="Draw today's card" className="w-full transition hover:-translate-y-1"><CardBack design={back} /></button>
        )}
      </div>
      <Pane title={`Card of the day · ${new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}`} bodyClass="space-y-2 p-3">
        {!d && <><P>One Major Arcana card per day, as a theme to carry with you. Take a breath, then click the card.</P><button className={BTN} onClick={draw}><Sun className="h-4 w-4" /> Draw today's card</button></>}
        {d && it && (
          <>
            <H3>{ROMAN[d.card.number]} · {d.card.name}{d.reversed ? " (reversed)" : ""}</H3>
            {it.lead && <P className="font-semibold">{it.lead}</P>}
            {it.paras.map((t, i) => <P key={i}>{t}</P>)}
            <P><b>Today's advice:</b> {d.card.advice}</P>
            <button className={BTN_GHOST} onClick={() => onSave({ spread: "daily", question: "Card of the day", draw: daily!.draw, note: "" })}><Save className="h-4 w-4" /> Save to journal</button>
            <p className="text-[11px] opacity-60">A new card is available tomorrow.</p>
          </>
        )}
      </Pane>
    </div>
  );
}

/* ───────── Library ───────── */

function LibraryTab() {
  const [settings] = useTarotSettings();
  const [filter, setFilter] = useState<"all" | "Major" | Suit>("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<TarotCard>(DECK[0]);
  const list = DECK.filter((c) => (filter === "all" || (filter === "Major" ? c.arcana === "Major" : c.suit === filter)) &&
    (!q || `${c.name} ${c.kw.join(" ")} ${c.rkw.join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Pane title={`Cards · ${list.length}`} bodyClass="space-y-3 p-3">
        <div className="flex flex-wrap gap-2">
          <input className={cn(FIELD, "max-w-[220px]")} placeholder="Search name or keyword" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cards" />
          {(["all", "Major", "Wands", "Cups", "Swords", "Pentacles"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full border px-3 py-1 text-[12px]", filter === f ? "border-[var(--st-accent)] bg-[var(--st-accent)] font-bold text-white" : "border-[var(--st-line)]")}>{f === "all" ? "All 78" : f}</button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-8">
          {list.map((c) => (
            <button key={c.id} onClick={() => setSel(c)} className={cn("rounded p-0.5 text-center text-[10px] leading-tight transition hover:-translate-y-0.5", sel.id === c.id && "ring-2 ring-[var(--st-accent)] shadow-[0_0_18px_-4px_rgba(176,143,192,0.7)]")}>
              <CardFace card={c} face={settings.face} className="text-[7px]" />
              <span className="mt-1 block truncate">{c.name}</span>
            </button>
          ))}
        </div>
      </Pane>
      <Pane wid="card" title={sel.name} right={<span className="text-[11px] opacity-70">{sel.arcana === "Major" ? `Major · ${ROMAN[sel.number]}` : `${sel.suit} · ${SUIT_EL[sel.suit!]}`}</span>} bodyClass="space-y-2 p-3">
        <div className="mx-auto w-32"><CardFace card={sel} face={settings.face} eager /></div>
        <DataTable caption="Card meanings" head={["Aspect", "Meaning"]} rows={[
          ["Upright", sel.upright], ["Reversed", sel.reversed], ["Keywords", sel.kw.join(", ")], ["Reversed keywords", sel.rkw.join(", ")],
          ["Love", sel.love], ["Work", sel.work], ["Advice", sel.advice], ["Yes / No", sel.yn === "yes" ? "Leans yes" : sel.yn === "no" ? "Leans no" : "Not yet / maybe"],
        ]} />
      </Pane>
    </div>
  );
}

/* ───────── Journal ───────── */

function JournalTab({ journal, setJournal }: { journal: JournalEntry[]; setJournal: (fn: (j: JournalEntry[]) => JournalEntry[]) => void }) {
  const [sel, setSel] = useState<string | null>(journal[0]?.id ?? null);
  const e = journal.find((x) => x.id === sel);
  const drawn = e ? decodeDraw(e.draw) ?? [] : [];
  const r = e ? READING_BY_ID.get(e.spread) : undefined;
  const freq = useMemo(() => {
    const m = new Map<string, number>();
    journal.forEach((j) => (decodeDraw(j.draw) ?? []).forEach((d) => m.set(d.card.id, (m.get(d.card.id) ?? 0) + 1)));
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [journal]);
  const text = (x: JournalEntry) => `${new Date(x.at).toLocaleString()} — ${READING_BY_ID.get(x.spread)?.name ?? x.spread}\n${x.question ? `Q: ${x.question}\n` : ""}${(decodeDraw(x.draw) ?? []).map((d, i) => `${i + 1}. ${READING_BY_ID.get(x.spread)?.positions[i]?.label ?? ""}: ${d.card.name}${d.reversed ? " (reversed)" : ""}`).join("\n")}${x.note ? `\nNotes: ${x.note}` : ""}`;

  if (!journal.length) return <div className="p-3"><Pane title="Journal" bodyClass="p-4"><P>No saved readings yet. Finish a reading on the Reading Table and choose "Save to journal".</P></Pane></div>;
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="space-y-3">
        <Pane title={`Entries · ${journal.length}`} bodyClass="max-h-[420px] overflow-y-auto">
          {journal.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={cn("block w-full border-b border-[var(--st-line)] px-3 py-2 text-left text-[12px]", sel === x.id && "bg-[var(--st-head)] shadow-[inset_3px_0_0_var(--st-mauve)]")}>
              <span className="block font-bold">{READING_BY_ID.get(x.spread)?.name ?? x.spread}</span>
              <span className="block opacity-70">{new Date(x.at).toLocaleDateString()} {x.question && `· ${x.question.slice(0, 40)}`}</span>
            </button>
          ))}
        </Pane>
        <Pane title="Cards that keep returning" bodyClass="space-y-1 p-3">
          {freq.map(([id, n]) => <Meter key={id} label={CARD_BY_ID.get(id)?.name} value={n} max={freq[0][1]} right={`×${n}`} />)}
          <P className="pt-1">A card that returns often can point to a theme still asking for your attention.</P>
        </Pane>
      </div>
      {e && (
        <Pane wid="journal-entry" title={r?.name ?? e.spread} right={<span className="flex gap-1">
          <button className={BTN_GHOST} onClick={() => { navigator.clipboard?.writeText(text(e)); toast.success("Copied"); }}><Copy className="h-3.5 w-3.5" /> Copy</button>
          <button className={BTN_GHOST} onClick={() => { setJournal((j) => j.filter((x) => x.id !== e.id)); setSel(null); }}><Trash2 className="h-3.5 w-3.5" /> Delete</button>
        </span>} bodyClass="space-y-3 p-3">
          <p className="text-[12px] opacity-70">{new Date(e.at).toLocaleString()}{e.question && ` · “${e.question}”`}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {drawn.map((d, i) => (
              <div key={i} className="text-center text-[10.5px]"><CardFace card={d.card} reversed={d.reversed} className="text-[7px]" /><span className="mt-1 block">{r?.positions[i]?.label}</span></div>
            ))}
          </div>
          <Field label="Notes"><textarea className={cn(FIELD, "min-h-24")} value={e.note} onChange={(ev) => setJournal((j) => j.map((x) => (x.id === e.id ? { ...x, note: ev.target.value } : x)))} /></Field>
        </Pane>
      )}
    </div>
  );
}

/* ───────── Birth cards ───────── */

const digitSum = (n: number) => String(n).split("").reduce((s, c) => s + Number(c), 0);
/** Birth-card method: month + day + year, sum its digits, reduce to 22 or less, then keep reducing for the paired card(s). */
function birthCards(m: number, d: number, y: number): number[] {
  let n = digitSum(m + d + y);
  while (n > 22) n = digitSum(n);
  const out = [n];
  while (n > 9) { n = digitSum(n); out.push(n); }
  return out.map((x) => (x === 22 ? 0 : x));
}

function BirthTab() {
  const [date, setDate] = useLocalState("ap.tarot.birth.v1", "");
  const [y, m, d] = date.split("-").map(Number);
  const ok = !!(y && m && d);
  const life = ok ? birthCards(m, d, y) : [];
  const yearNow = new Date().getFullYear();
  const yearCard = ok ? birthCards(m, d, yearNow)[0] : null;
  const [settings] = useTarotSettings();
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Pane title="Birth date" bodyClass="space-y-3 p-3">
        <Field label="Date of birth"><input type="date" className={FIELD} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <MethodNote>Add month + day + year, add the digits of the result, and reduce until it is 22 or less (22 = The Fool). If the result has two digits, it pairs with the card of its digit sum. The year card uses this year in place of your birth year.</MethodNote>
      </Pane>
      <div className="space-y-3">
        {!ok && <Pane title="Your birth cards" bodyClass="p-4"><P>Enter a birth date to see your soul and personality cards.</P></Pane>}
        {ok && (
          <Pane title="Your birth cards" bodyClass="space-y-3 p-3">
            <div className="flex flex-wrap justify-center gap-4">
              {life.map((n, i) => (
                <div key={i} className="w-28 text-center text-[11px]"><CardFace card={DECK[n]} face={settings.face} /><span className="mt-1 block font-bold">{MAJOR_NAMES[n]}</span><span className="opacity-70">{life.length > 1 ? (i === 0 ? "Personality card" : i === life.length - 1 ? "Soul card" : "Middle card") : "Personality & soul card"}</span></div>
              ))}
            </div>
            {life.map((n, i) => <P key={i}><b>{MAJOR_NAMES[n]}:</b> {DECK[n].upright}</P>)}
          </Pane>
        )}
        {yearCard != null && (
          <Pane title={`Year card · ${yearNow}`} bodyClass="flex gap-3 p-3">
            <div className="w-20 shrink-0"><CardFace card={DECK[yearCard]} face={settings.face} className="text-[7px]" /></div>
            <div className="space-y-1"><H3>{MAJOR_NAMES[yearCard]}</H3><P>{DECK[yearCard].upright}</P><P><b>For the year:</b> {DECK[yearCard].advice}</P></div>
          </Pane>
        )}
      </div>
    </div>
  );
}

/* ───────── Spreads guide ───────── */

function SpreadsTab({ onUse }: { onUse: (id: string) => void }) {
  const [topic, setTopic] = useState<string>("all");
  const list = READINGS.filter((r: Reading) => topic === "all" || r.topic === topic);
  return (
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap gap-2">
        {TOPICS.map((t) => <button key={t.id} onClick={() => setTopic(t.id)} className={cn("rounded-full border px-3 py-1 text-[12px]", topic === t.id ? "border-[var(--st-accent)] bg-[var(--st-accent)] font-bold text-white" : "border-[var(--st-line)]")}>{t.label}</button>)}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((r) => (
          <Pane key={r.id} title={r.name} right={<span className="text-[11px] opacity-70">{r.positions.length} cards</span>} bodyClass="space-y-2 p-3">
            <P className="italic">{r.tagline}</P>
            <ol className="list-decimal space-y-0.5 pl-5 text-[12px]">{r.positions.map((p, i) => <li key={i}>{p.label}</li>)}</ol>
            <button className={BTN} onClick={() => onUse(r.id)}>Use this spread</button>
          </Pane>
        ))}
      </div>
      <Pane title="Reading tips" bodyClass="grid gap-3 p-3 md:grid-cols-2">
        {TIPS.map((t) => <div key={t.title}><H3>{t.title}</H3>{t.body.map((b, i) => <P key={i}>{b}</P>)}</div>)}
      </Pane>
    </div>
  );
}

/* ───────── Quiz ───────── */

type QuizMode = "name" | "keyword";
function makeQ(pool: TarotCard[]) {
  const ans = pool[randomInt(pool.length)];
  const opts = new Set([ans.id]);
  while (opts.size < 4) opts.add(pool[randomInt(pool.length)].id);
  return { ans, opts: shuffleCards([...opts].map((id) => CARD_BY_ID.get(id)!)) };
}

function QuizTab() {
  const [mode, setMode] = useState<QuizMode>("name");
  const [deckSel, setDeckSel] = useState<"major" | "full">("major");
  const pool = deckSel === "major" ? DECK.slice(0, 22) : DECK;
  const [q, setQ] = useState(() => makeQ(DECK.slice(0, 22)));
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [best, setBest] = useLocalState("ap.tarot.quiz.best.v1", 0);
  const answer = (id: string) => {
    if (chosen) return;
    setChosen(id);
    const right = id === q.ans.id;
    const s = { right: score.right + (right ? 1 : 0), total: score.total + 1 };
    setScore(s);
    if (s.right > best) setBest(s.right);
  };
  const next = (p = pool) => { setQ(makeQ(p)); setChosen(null); };
  return (
    <div className="grid gap-3 p-3 md:grid-cols-[260px_minmax(0,1fr)]">
      <Pane title="Quiz settings" bodyClass="space-y-3 p-3">
        <Field label="Question type"><select className={FIELD} value={mode} onChange={(e) => { setMode(e.target.value as QuizMode); next(); }}><option value="name">Name the card from its art</option><option value="keyword">Match keywords to a card</option></select></Field>
        <Field label="Cards"><select className={FIELD} value={deckSel} onChange={(e) => { const v = e.target.value as "major" | "full"; setDeckSel(v); next(v === "major" ? DECK.slice(0, 22) : DECK); }}><option value="major">Major Arcana (22)</option><option value="full">Full deck (78)</option></select></Field>
        <div className="grid grid-cols-2 gap-2"><NumTile label="Score" value={`${score.right}/${score.total}`} /><NumTile label="Best score" value={best} /></div>
        <button className={BTN_GHOST} onClick={() => setScore({ right: 0, total: 0 })}>Reset score</button>
      </Pane>
      <Pane wid="quiz" title={mode === "name" ? "Which card is this?" : "Which card has these keywords?"} bodyClass="space-y-3 p-3">
        {mode === "name" ? <div className="mx-auto w-32"><CardFace card={q.ans} face="classic" eager /></div>
          : <p className="rounded bg-[var(--st-head)] p-3 text-center text-[15px] italic">{q.ans.kw.join(" · ")}</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          {q.opts.map((c) => (
            <button key={c.id} onClick={() => answer(c.id)} className={cn("rounded border px-3 py-2 text-left text-[13px] transition",
              !chosen && "border-[var(--st-line)] hover:border-[var(--st-accent)]",
              chosen && c.id === q.ans.id && "border-emerald-500 bg-emerald-900/40",
              chosen === c.id && c.id !== q.ans.id && "border-red-500 bg-red-900/40",
              chosen && c.id !== q.ans.id && chosen !== c.id && "border-[var(--st-line)] opacity-60")}>{c.name}</button>
          ))}
        </div>
        {chosen && <><P>{chosen === q.ans.id ? "Correct. " : `It is ${q.ans.name}. `}{q.ans.upright}</P><button className={BTN} onClick={() => next()}>Next question</button></>}
      </Pane>
    </div>
  );
}
