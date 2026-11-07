import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/chat";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SignInCard } from "@/components/chat/ChatParts";

// Private account storage. Saving anything (charts, readings, journals, logs)
// needs a Google sign-in; the data is kept in the signed-in person's own
// server-side vault and is never visible to anyone else.

export type VaultKey = "charts" | "tarot.saved" | "tarot.journal" | "prashna.log" | "match.saved" | "finder.saved";
/** Where each list lived in this browser before accounts existed. */
export const LEGACY_KEYS: Record<VaultKey, string> = {
  charts: "ap.charts.v1",
  "tarot.saved": "ap.tarot.saved.v1",
  "tarot.journal": "ap.tarot.journal.v1",
  "prashna.log": "ap.prashna.log.v1",
  "match.saved": "ap.match.saved.v1",
  "finder.saved": "ap.finder.saved.v1",
};

type Status = "signed-out" | "loading" | "ready" | "error";
type Updater = (prev: unknown[]) => unknown[];

interface AccountCtx {
  status: Status;
  values: Partial<Record<VaultKey, unknown[]>>;
  update: (key: VaultKey, fn: Updater, reason?: string) => void;
  /** Runs `then` now when signed in; otherwise asks the visitor to sign in and runs it afterwards. */
  requireSignIn: (reason: string, then?: () => void) => boolean;
  wipe: () => Promise<boolean>;
  reload: () => void;
}

const Ctx = createContext<AccountCtx | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user, isLoading, getToken } = useAuth();
  const [status, setStatus] = useState<Status>("signed-out");
  const [values, setValues] = useState<AccountCtx["values"]>({});
  const valuesRef = useRef(values);
  const [prompt, setPrompt] = useState<string | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const timers = useRef<Partial<Record<VaultKey, number>>>({});
  const [nonce, setNonce] = useState(0);
  const uid = user?.id ?? null;

  const commit = (v: AccountCtx["values"]) => { valuesRef.current = v; setValues(v); };

  useEffect(() => {
    if (isLoading) return;
    if (!uid) { commit({}); setStatus("signed-out"); return; }
    let live = true;
    setStatus("loading");
    void (async () => {
      const r = await api<{ values?: Record<string, unknown> }>("/vault", await getToken(), { method: "GET" });
      if (!live) return;
      if (!r.ok) { setStatus("error"); return; }
      const v: AccountCtx["values"] = {};
      for (const [k, val] of Object.entries(r.data.values ?? {})) if (Array.isArray(val)) v[k as VaultKey] = val;
      commit(v);
      setStatus("ready");
    })();
    return () => { live = false; };
  }, [uid, isLoading, getToken, nonce]);

  // Finish the action the visitor started before signing in.
  useEffect(() => {
    if (status !== "ready" || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    setPrompt(null);
    run();
  }, [status]);

  const push = useCallback((key: VaultKey) => {
    window.clearTimeout(timers.current[key]);
    timers.current[key] = window.setTimeout(async () => {
      const r = await api<{ message?: string }>("/vault/put", await getToken(), { method: "POST", body: JSON.stringify({ key, value: valuesRef.current[key] ?? [] }) });
      if (!r.ok) {
        toast.error(r.data.message || "Could not save to your account. Please try again.");
        setNonce((n) => n + 1);
      }
    }, 350);
  }, [getToken]);

  const requireSignIn = useCallback((reason: string, then?: () => void) => {
    if (uid && status === "ready") { then?.(); return true; }
    if (uid && status === "loading") { pending.current = then ?? null; return false; }
    if (uid && status === "error") { toast.error("Your account could not be reached. Please try again."); setNonce((n) => n + 1); return false; }
    pending.current = then ?? null;
    setPrompt(reason);
    return false;
  }, [uid, status]);

  const update = useCallback((key: VaultKey, fn: Updater, reason = "Sign in with Google to save. What you save stays private to your account.") => {
    requireSignIn(reason, () => {
      commit({ ...valuesRef.current, [key]: fn(valuesRef.current[key] ?? []) });
      push(key);
    });
  }, [requireSignIn, push]);

  const wipe = useCallback(async () => {
    const r = await api("/vault/wipe", await getToken(), { method: "POST", body: "{}" });
    if (r.ok) commit({});
    return r.ok;
  }, [getToken]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return (
    <Ctx.Provider value={{ status, values, update, requireSignIn, wipe, reload }}>
      {children}
      <Dialog open={prompt !== null} onOpenChange={(o) => { if (!o) { setPrompt(null); pending.current = null; } }}>
        <DialogContent className="max-w-sm border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">Sign in to save</DialogTitle>
          <DialogDescription className="sr-only">{prompt}</DialogDescription>
          <SignInCard
            title="Sign in to save"
            reason={prompt ?? ""}
            note="Your saved charts and journals are kept in your own account. Nobody else can see them. Famous charts are included for every signed-in member."
          />
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAccount() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAccount must be used within AccountProvider");
  return c;
}

/** A private list in the signed-in person's account. Changing it while signed out asks them to sign in first. */
// eslint-disable-next-line react-refresh/only-export-components
export function useVaultList<T>(key: VaultKey, reason?: string) {
  const { values, update, status } = useAccount();
  const list = (values[key] ?? []) as T[];
  const set = useCallback((fn: (prev: T[]) => T[]) => update(key, (p) => fn(p as T[]), reason), [update, key, reason]);
  return [list, set, status] as const;
}

/** Lists still sitting in this browser from before accounts existed. */
// eslint-disable-next-line react-refresh/only-export-components
export function readLegacy(): Partial<Record<VaultKey, unknown[]>> {
  const out: Partial<Record<VaultKey, unknown[]>> = {};
  for (const [k, lk] of Object.entries(LEGACY_KEYS) as [VaultKey, string][]) {
    try {
      const v = JSON.parse(localStorage.getItem(lk) ?? "null");
      if (Array.isArray(v) && v.length) out[k] = v;
    } catch { /* ignore */ }
  }
  return out;
}
