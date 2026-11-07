import { useMemo, useState } from "react";
import { FAMOUS } from "@/data/famous";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, CloudUpload, Download, ExternalLink, Loader2, Lock, LogOut, Search, ShieldCheck, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageShell, PageHeader, Container, SectionTitle } from "@/components/layout/PageShell";
import { SignInButton } from "@/components/account/AccountParts";
import { useSavedCharts, type SavedChart } from "@/lib/storage";
import { useAuth } from "@/hooks/useAuth";
import { useAccount, readLegacy, LEGACY_KEYS, type VaultKey } from "@/hooks/useAccount";
import { encodeBirth, formatDate } from "@/lib/astro/time";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const PROGRAMS: [string, string][] = [["Western", "/software/western"], ["BaZi", "/software/chinese"], ["KP", "/software/kp"], ["Match", "/software/matching"]];
const LEGACY_LABEL: Record<VaultKey, [string, string]> = {
  charts: ["chart", "charts"], "tarot.saved": ["tarot reading", "tarot readings"], "tarot.journal": ["tarot journal entry", "tarot journal entries"], "prashna.log": ["Prashna question", "Prashna questions"], "match.saved": ["saved match", "saved matches"], "finder.saved": ["saved search", "saved searches"],
};

function ChartCard({ c, onRemove }: { c: SavedChart; onRemove?: () => void }) {
  const q = encodeBirth(c.input);
  return (
    <li className="card-cream flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-display text-2xl font-semibold text-plum">{c.input.name || "Unnamed chart"}</h3>
          <p className="text-sm text-plum/75">{formatDate(new Date(c.input.date + "T12:00:00Z"), "UTC")} · {c.input.timeUnknown ? "time unknown" : c.input.time}</p>
          <p className="truncate text-sm text-plum/75">{c.input.place}</p>
        </div>
        {onRemove && <button onClick={onRemove} aria-label={`Delete ${c.input.name || "chart"}`} className="rounded-lg p-2 text-plum/60 hover:bg-magenta/10 hover:text-magenta"><Trash2 className="h-4 w-4" /></button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link to={`/kundli?${q}`} className="btn-saffron px-3 py-1.5 text-sm">Kundli</Link>
        {PROGRAMS.map(([l, p]) => <Link key={p} to={`${p}?${q}`} className="rounded-lg border border-gold/50 px-3 py-1.5 font-semibold text-plum hover:border-plum">{l}</Link>)}
      </div>
      {c.famous
        ? <Link to={`/famous/${c.id.slice(7)}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-saffron-deep hover:underline">Sources and life events <ArrowRight className="h-3 w-3" /></Link>
        : c.nation
        ? <Link to={`/nations/${c.id.slice(7)}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-saffron-deep hover:underline">Founding data and sources <ArrowRight className="h-3 w-3" /></Link>
        : <p className="mt-3 text-xs text-plum/55">Saved {formatDate(new Date(c.savedAt))}</p>}
    </li>
  );
}

function SignedOut() {
  return (
    <Container className="py-12">
      <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/15 px-3 py-1 text-sm font-semibold text-plum"><Lock className="h-3.5 w-3.5" /> Members only</span>
          <h2 className="mt-3 font-display text-4xl font-semibold text-plum">Sign in to keep your charts</h2>
          <p className="mt-2 text-plum/80">Sign in with Google to save charts, tarot readings and question logs. They are stored privately in your account and follow you to any device.</p>
          <ul className="mt-4 space-y-2 text-sm text-plum/85">
            {["Your saved charts are visible only to you", "Every Famous Chart is ready to open in any program", "Calculating charts stays free, with or without an account"].map((t) => (
              <li key={t} className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-saffron-deep" aria-hidden /> {t}</li>
            ))}
          </ul>
          <SignInButton className="mt-6" />
        </div>
        <div className="card-cream relative overflow-hidden p-6">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-saffron/20 blur-2xl" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-saffron-deep">Waiting in your account</p>
          <ul className="mt-3 space-y-2">
            {["Your own charts", `${FAMOUS.length} Famous Charts`, "Countries & States", "Tarot readings & journal", "Prashna question log"].map((t, i) => (
              <li key={t} className="flex items-center gap-3 rounded-xl border border-gold/40 bg-white/70 px-3 py-2.5 text-sm font-semibold text-plum">
                {i === 1 ? <Star className="h-4 w-4 fill-gold text-gold" /> : <Bookmark className="h-4 w-4 text-gold" />} {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Container>
  );
}

function LegacyImport() {
  const { update } = useAccount();
  const [legacy, setLegacy] = useState(() => readLegacy());
  const keys = Object.keys(legacy) as VaultKey[];
  if (!keys.length) return null;
  const summary = keys.map((k) => { const n = legacy[k]!.length; return `${n} ${LEGACY_LABEL[k][n === 1 ? 0 : 1]}`; }).join(", ");
  const sig = (x: unknown) => { const o = x as { id?: string; input?: SavedChart["input"] }; return o.input ? `${o.input.name}|${o.input.date}|${o.input.time}|${o.input.place}` : o.id ?? JSON.stringify(x); };
  const move = () => {
    for (const k of keys) {
      const add = legacy[k]!;
      update(k, (prev) => { const seen = new Set(prev.map(sig)); return [...prev, ...add.filter((x) => !seen.has(sig(x)))]; });
      localStorage.removeItem(LEGACY_KEYS[k]);
    }
    setLegacy({});
    toast.success("Moved to your account");
  };
  const discard = () => { keys.forEach((k) => localStorage.removeItem(LEGACY_KEYS[k])); setLegacy({}); toast("Removed from this browser"); };
  return (
    <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-saffron/50 bg-saffron/10 p-5 sm:flex-row sm:items-center">
      <CloudUpload className="h-8 w-8 shrink-0 text-saffron-deep" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold text-plum">Found in this browser from before accounts: {summary}.</p>
        <p className="text-sm text-plum/75">Move them into your private account, or remove them from this browser.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={move} className="btn-saffron">Move to my account</button>
        <button onClick={discard} className="btn-outline-plum">Remove</button>
      </div>
    </div>
  );
}

export default function MyCharts() {
  const { user, signOut } = useAuth();
  const { status, values, wipe, reload } = useAccount();
  const { own, famous, nations, remove } = useSavedCharts();
  const [busy, setBusy] = useState(false);
  const [cq, setCq] = useState("");
  const match = (c: SavedChart) => (c.input.name || "Unnamed chart").toLowerCase().includes(cq.trim().toLowerCase());
  const counts = useMemo(() => ({ readings: (values["tarot.saved"] ?? []).length + (values["tarot.journal"] ?? []).length, prashna: (values["prashna.log"] ?? []).length, matches: (values["match.saved"] ?? []).length }), [values]);

  const download = () => {
    const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), account: user?.email, data: values }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "astro-prophecies-my-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const wipeAll = async () => {
    setBusy(true);
    const ok = await wipe();
    setBusy(false);
    if (ok) toast.success("Everything saved in your account was deleted");
    else toast.error("Could not delete right now. Please try again.");
  };
  const wipeDevice = () => {
    Object.keys(localStorage).filter((k) => k.startsWith("ap.")).forEach((k) => localStorage.removeItem(k));
    toast.success("Settings and data stored in this browser were removed");
  };

  const subtitle = user
    ? <>Signed in as <span className="font-semibold">{user.email}</span>. Charts you save are private to your account. Nobody else can see them.</>
    : "Your private charts, plus the Famous Charts for every signed-in member.";

  return (
    <PageShell title="My charts">
      <PageHeader title="My charts" subtitle={subtitle} side={["Private", "Yours", "Any device"]}>
        {user && (
          <div className="flex flex-wrap gap-2">
            <Link to="/software/astrology" className="btn-saffron">New chart <ArrowRight className="h-4 w-4" /></Link>
            {status === "ready" && <button onClick={download} className="btn-outline-plum"><Download className="h-4 w-4" /> Download my data</button>}
          </div>
        )}
      </PageHeader>

      {!user ? <SignedOut /> : status === "loading" ? (
        <Container className="py-16 text-center text-plum/70"><Loader2 className="mx-auto h-7 w-7 animate-spin text-saffron" aria-hidden /><p className="mt-2">Opening your account…</p></Container>
      ) : status === "error" ? (
        <Container className="py-16"><div className="card-cream mx-auto max-w-md p-6 text-center"><p className="font-semibold text-plum">Your account could not be reached.</p><button onClick={reload} className="btn-saffron mt-4">Try again</button></div></Container>
      ) : (
        <Container className="py-10">
          <LegacyImport />

          <div className="relative mb-8 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum/50" aria-hidden />
            <input aria-label="Search saved and famous charts" className="field pl-9" placeholder="Search charts by name" value={cq} onChange={(e) => setCq(e.target.value)} />
          </div>

          <section>
            <SectionTitle title="Saved by you" sub={`${own.length} ${own.length === 1 ? "chart" : "charts"} · private to your account${counts.readings ? ` · ${counts.readings} tarot entries` : ""}${counts.prashna ? ` · ${counts.prashna} Prashna questions` : ""}${counts.matches ? ` · ${counts.matches} saved ${counts.matches === 1 ? "match" : "matches"}` : ""}`} />
            {own.length ? (
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {own.filter(match).map((c) => <ChartCard key={c.id} c={c} onRemove={() => { remove(c.id); toast("Chart removed"); }} />)}
              </ul>
            ) : (
              <div className="card-cream mx-auto max-w-lg p-8 text-center">
                <Bookmark className="mx-auto h-8 w-8 text-gold" aria-hidden />
                <h3 className="mt-2 font-display text-2xl font-semibold text-plum">No saved charts yet</h3>
                <p className="mt-1 text-plum/75">Open a Kundli and press Save to keep it here.</p>
              </div>
            )}
          </section>

          <section className="mt-14">
            <SectionTitle title="Famous Charts" sub="Shared with every signed-in member. Historical figures, cited data, read-only." action={<Link to="/famous" className="btn-outline-plum">About these charts <ArrowRight className="h-4 w-4" /></Link>} />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {famous.filter(match).map((c) => <ChartCard key={c.id} c={c} />)}
            </ul>
          </section>

          <section className="mt-14">
            <SectionTitle title="Countries & States" sub="Founding charts from public-record dates. Shared with every signed-in member, read-only." action={<Link to="/nations" className="btn-outline-plum">About these charts <ArrowRight className="h-4 w-4" /></Link>} />
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {nations.filter(match).map((c) => <ChartCard key={c.id} c={c} />)}
            </ul>
          </section>

          <div className="mt-12 grid gap-3 lg:grid-cols-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-gold/40 p-5">
              <p className="flex-1 text-sm text-plum/80">Sign out of this browser. Your saved charts stay safe in your account.</p>
              <button onClick={signOut} className="btn-outline-plum self-start"><LogOut className="h-4 w-4" /> Sign out</button>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-magenta/30 p-5">
              <p className="flex-1 text-sm text-plum/80">Remove settings, cities and japa counts stored in this browser. Your account is not touched.</p>
              <button onClick={wipeDevice} className="btn-outline-plum self-start border-magenta text-magenta"><Trash2 className="h-4 w-4" /> Clear this browser</button>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-magenta/30 p-5">
              <p className="flex-1 text-sm text-plum/80">Permanently delete every chart, reading and log saved in your account.</p>
              <AlertDialog>
                <AlertDialogTrigger asChild><button disabled={busy} className="btn-outline-plum self-start border-magenta text-magenta"><Trash2 className="h-4 w-4" /> Delete my saved data</button></AlertDialogTrigger>
                <AlertDialogContent className="bg-cream">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="font-display text-2xl text-plum">Delete everything you saved?</AlertDialogTitle>
                    <AlertDialogDescription>This removes all your saved charts, tarot readings, journal entries, Prashna questions and saved matches from your account. It cannot be undone.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void wipeAll()} className="bg-magenta text-white hover:bg-magenta/90">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
          <p className="mt-4 flex items-center gap-1 text-xs text-plum/60"><ExternalLink className="h-3 w-3" aria-hidden /> Share links contain the birth details in the address. Only share them with people you trust.</p>
        </Container>
      )}
    </PageShell>
  );
}
