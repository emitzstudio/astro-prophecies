import { Fragment, useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Loader2, LogIn, LogOut, RefreshCw, Trash2, Clock, Users, Activity } from "lucide-react";
import { PageShell, PageHeader, Container } from "@/components/layout/PageShell";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/chat";
import { cn } from "@/lib/utils";

type UserRow = { email: string; name: string; logins: number; logouts: number; totalSecs: number; lastSeen: number; sections: Record<string, number> };
type Report = {
  days: number; totalSecs: number; users: UserRow[];
  sections: { name: string; secs: number }[]; byDay: { day: string; secs: number }[];
  log: { ts: number; email: string; name: string; type: "login" | "logout" }[];
};

const mins = (s: number) => {
  const m = Math.round(s / 60);
  if (s > 0 && m === 0) return "<1 min";
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
};
const when = (t: number) => new Date(t).toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function AdminUsage() {
  const { getToken } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Report | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(true);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true); setErr("");
    const r = await api<Report & { message?: string }>(`/usage/report?days=${days}`, await getToken());
    if (r.ok) setData(r.data); else setErr(r.data.message || `Could not load the log (${r.status}).`);
    setBusy(false);
  }, [days, getToken]);
  useEffect(() => { void load(); }, [load]);

  const clear = async () => {
    if (!window.confirm("Delete the whole usage log? This cannot be undone.")) return;
    await api("/usage/clear", await getToken(), { method: "POST", body: "{}" });
    void load();
  };

  const maxSec = Math.max(1, ...(data?.sections.map((s) => s.secs) ?? [1]));
  const maxDay = Math.max(1, ...(data?.byDay.map((d) => d.secs) ?? [1]));

  return (
    <PageShell>
      <PageHeader title="Usage log" crumbs={[]} subtitle="Who signed in and out, and how many minutes each signed-in account spent in each section. Visible to the administrator only." />
      <Container className="space-y-6 py-8">
        <div className="flex flex-wrap items-center gap-2">
          {[7, 30, 90].map((d) => (
            <button key={d} onClick={() => setDays(d)} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", days === d ? "border-plum bg-plum text-cream" : "border-gold/40 bg-white text-plum hover:bg-gold/10")}>Last {d} days</button>
          ))}
          <button onClick={() => void load()} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-white px-4 py-1.5 text-sm font-semibold text-plum hover:bg-gold/10"><RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} aria-hidden />Refresh</button>
          <button onClick={() => void clear()} className="inline-flex items-center gap-1.5 rounded-full border border-magenta/40 bg-white px-4 py-1.5 text-sm font-semibold text-magenta hover:bg-magenta/10"><Trash2 className="h-4 w-4" aria-hidden />Clear log</button>
        </div>

        {err && <p className="card-cream p-4 text-sm text-magenta" role="alert">{err}</p>}
        {busy && !data && <div className="grid place-items-center py-16"><Loader2 className="h-6 w-6 animate-spin text-plum" aria-label="Loading" /></div>}

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { i: Users, l: "Signed-in accounts", v: String(data.users.length) },
                { i: LogIn, l: "Sign-ins", v: String(data.users.reduce((a, u) => a + u.logins, 0)) },
                { i: Clock, l: "Total time on site", v: mins(data.totalSecs) },
              ].map((c) => (
                <div key={c.l} className="card-cream flex items-center gap-4 p-5">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#0B5A42] text-cream"><c.i className="h-5 w-5" aria-hidden /></span>
                  <div><div className="font-display text-3xl font-semibold leading-none text-plum">{c.v}</div><div className="mt-1 text-xs font-semibold uppercase tracking-wider text-plum/60">{c.l}</div></div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="card-cream p-5">
                <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-plum"><Activity className="h-5 w-5 text-saffron" aria-hidden />Minutes by section</h2>
                {data.sections.length === 0 && <p className="mt-3 text-sm text-plum/70">No time logged yet.</p>}
                <ul className="mt-3 space-y-2">
                  {data.sections.map((s) => (
                    <li key={s.name}>
                      <div className="flex justify-between text-sm"><span className="font-semibold text-plum">{s.name}</span><span className="text-plum/70">{mins(s.secs)}</span></div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-gold/15"><div className="h-full rounded-full bg-gradient-to-r from-[#0B5A42] to-saffron" style={{ width: `${(s.secs / maxSec) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="card-cream p-5">
                <h2 className="font-display text-2xl font-semibold text-plum">Minutes per day</h2>
                {data.byDay.length === 0 && <p className="mt-3 text-sm text-plum/70">No time logged yet.</p>}
                <div className="mt-4 flex h-40 items-end gap-1.5">
                  {data.byDay.map((d) => (
                    <div key={d.day} className="group flex flex-1 flex-col items-center justify-end" title={`${d.day}: ${mins(d.secs)}`}>
                      <div className="w-full rounded-t bg-[#0B5A42] group-hover:bg-saffron" style={{ height: `${Math.max(4, (d.secs / maxDay) * 100)}%` }} />
                      <span className="mt-1 text-[10px] text-plum/60">{d.day.slice(8)}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="card-cream overflow-hidden">
              <h2 className="px-5 pt-5 font-display text-2xl font-semibold text-plum">Accounts</h2>
              <div className="overflow-x-auto p-2 sm:p-4">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wider text-plum/60"><tr><th className="p-2" /><th className="p-2">Account</th><th className="p-2">Sign-ins</th><th className="p-2">Sign-outs</th><th className="p-2">Time</th><th className="p-2">Last seen</th></tr></thead>
                  <tbody>
                    {data.users.length === 0 && <tr><td colSpan={6} className="p-4 text-plum/70">No signed-in activity yet.</td></tr>}
                    {data.users.map((u) => (
                      <Fragment key={u.email}>
                        <tr className="cursor-pointer border-t border-gold/20 hover:bg-gold/5" onClick={() => setOpen(open === u.email ? null : u.email)}>
                          <td className="p-2 text-plum/60">{open === u.email ? <ChevronDown className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}</td>
                          <td className="p-2 font-semibold text-plum">{u.email}</td>
                          <td className="p-2">{u.logins}</td><td className="p-2">{u.logouts}</td>
                          <td className="p-2 font-semibold">{mins(u.totalSecs)}</td><td className="p-2 text-plum/70">{when(u.lastSeen)}</td>
                        </tr>
                        {open === u.email && (
                          <tr className="bg-gold/5"><td /><td colSpan={5} className="p-3">
                            <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                              {Object.entries(u.sections).sort((a, b) => b[1] - a[1]).map(([n, s]) => <li key={n} className="flex justify-between border-b border-gold/15 py-1"><span>{n}</span><span className="text-plum/70">{mins(s)}</span></li>)}
                              {Object.keys(u.sections).length === 0 && <li className="text-plum/70">No section time yet.</li>}
                            </ul>
                          </td></tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card-cream p-5">
              <h2 className="font-display text-2xl font-semibold text-plum">Sign-in and sign-out log</h2>
              <ul className="mt-3 divide-y divide-gold/20">
                {data.log.length === 0 && <li className="py-3 text-sm text-plum/70">Nothing yet.</li>}
                {data.log.map((l, i) => (
                  <li key={i} className="flex items-center gap-3 py-2 text-sm">
                    <span className={cn("grid h-7 w-7 place-items-center rounded-full", l.type === "login" ? "bg-[#0B5A42] text-cream" : "bg-plum/10 text-plum")}>{l.type === "login" ? <LogIn className="h-3.5 w-3.5" aria-hidden /> : <LogOut className="h-3.5 w-3.5" aria-hidden />}</span>
                    <span className="font-semibold text-plum">{l.email}</span>
                    <span className="text-plum/70">{l.type === "login" ? "signed in" : "signed out"}</span>
                    <span className="ml-auto text-plum/60">{when(l.ts)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-plum/60">Only signed-in accounts are logged. A "sign-in" is counted when a signed-in browser session starts. Time counts only while the tab is visible. Entries are deleted after 120 days.</p>
            </section>
          </>
        )}
      </Container>
    </PageShell>
  );
}
