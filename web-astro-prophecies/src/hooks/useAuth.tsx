import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

// Rork Auth (Google sign-in). Tokens live in localStorage, shared between the
// main site and the chat window (same origin), so signing in once covers both.

const AUTH_URL = import.meta.env.EXPO_PUBLIC_RORK_AUTH_URL as string;
const APP_KEY = import.meta.env.EXPO_PUBLIC_RORK_APP_KEY as string;

const RELAY_URL = ((import.meta.env.EXPO_PUBLIC_RORK_FUNCTIONS_URL as string | undefined) ?? "").replace(/\/$/, "");

function timed(url: string, init: RequestInit, ms: number): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { ...init, signal: ctl.signal }).finally(() => clearTimeout(t));
}

/**
 * POST to the auth service. Direct and relay calls are raced (first good answer wins) so a
 * blocked or slow route never makes sign-in wait. The one-time `token` exchange is never
 * sent twice: direct first with a short timeout, then the relay.
 */
async function authPost(op: "initiate" | "token" | "refresh", body: unknown): Promise<Response> {
  const init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  const direct = `${AUTH_URL}/oauth/${op}`;
  const relay = RELAY_URL ? `${RELAY_URL}/auth-relay/${op}` : "";
  if (!relay) return fetch(direct, init);
  if (op === "token") {
    try { return await timed(direct, init, 6000); } catch { return timed(relay, init, 15000); }
  }
  const attempts = [timed(direct, init, 12000), timed(relay, init, 12000)].map((p) =>
    p.then((r) => { if (r.status >= 500) throw new Error("auth " + r.status); return r; }));
  try {
    return await new Promise<Response>((resolve, reject) => {
      let failed = 0;
      for (const a of attempts) a.then(resolve, () => { if (++failed === attempts.length) reject(new Error("auth unreachable")); });
    });
  } catch { return fetch(direct, init); }
}

export const ACCESS_TOKEN_KEY = "rork:access_token";
const REFRESH_TOKEN_KEY = "rork:refresh_token";
const CODE_VERIFIER_KEY = "rork:pkce_verifier";
export const RETURN_PATH_KEY = "ap.auth.return";

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function generateCodeVerifier(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return b64url(bytes);
}
async function generateCodeChallenge(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(hash));
}

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  picture?: string;
}

function userFromToken(token: string): AuthUser | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return { id: payload.sub, email: payload.email ?? "", name: payload.name, picture: payload.picture };
  } catch {
    return null;
  }
}

/** Preview = inside the Rork iframe, or a window opened from it on the preview host. */
function isPreviewEnv(): boolean {
  if (window.parent !== window) return true;
  return /\.rork\.live$/.test(window.location.hostname) || window.location.hostname === "localhost";
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isSigningIn: boolean;
  error: string | null;
  signIn: (provider: "google") => Promise<void>;
  signOut: () => void;
  clearError: () => void;
  exchangeCode: (code: string) => Promise<void>;
  /** Returns a fresh access token (refreshing if needed), or null when signed out. */
  getToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listenerRef = useRef<((event: MessageEvent) => void) | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const signOut = useCallback(() => {
    // Record the sign-out (and any unsent minutes) while the token still exists.
    try { const t = localStorage.getItem(ACCESS_TOKEN_KEY); if (t) void fetch("/~api/usage/record", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify({ items: [{ type: "logout" }] }) }).catch(() => {}); } catch { /* ignore */ }
    sessionStorage.removeItem("ap.usage.sid");
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(CODE_VERIFIER_KEY);
    setUser(null);
  }, []);

  const refreshToken = useCallback(async (): Promise<string | null> => {
    const stored = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!stored) return null;
    try {
      const response = await authPost("refresh", { app_key: APP_KEY, refresh_token: stored });
      if (!response.ok) {
        signOut();
        return null;
      }
      const { access_token } = await response.json();
      localStorage.setItem(ACCESS_TOKEN_KEY, access_token);
      setUser(userFromToken(access_token));
      return access_token as string;
    } catch {
      return null;
    }
  }, [signOut]);

  const getToken = useCallback(async () => {
    const t = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (t && userFromToken(t)) return t;
    return refreshToken();
  }, [refreshToken]);

  useEffect(() => {
    void (async () => {
      try {
        const t = localStorage.getItem(ACCESS_TOKEN_KEY);
        const decoded = t ? userFromToken(t) : null;
        if (decoded) setUser(decoded);
        else if (localStorage.getItem(REFRESH_TOKEN_KEY)) await refreshToken();
      } finally {
        setIsLoading(false);
      }
    })();
    // Keep the main site and the chat window in sync.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== ACCESS_TOKEN_KEY) return;
      setUser(e.newValue ? userFromToken(e.newValue) : null);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      if (listenerRef.current) window.removeEventListener("message", listenerRef.current);
    };
  }, [refreshToken]);

  const exchangeCode = useCallback(async (code: string) => {
    const verifier = localStorage.getItem(CODE_VERIFIER_KEY);
    if (!verifier) {
      setError("Sign-in expired — please try again.");
      return;
    }
    localStorage.removeItem(CODE_VERIFIER_KEY);
    const response = await authPost("token", { app_key: APP_KEY, code, code_verifier: verifier });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error || `Sign-in failed (${response.status})`);
      return;
    }
    const { access_token, refresh_token, user: userData } = await response.json();
    localStorage.setItem(ACCESS_TOKEN_KEY, access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token);
    setUser(userData ?? userFromToken(access_token));
  }, []);

  const signIn = useCallback(async (provider: "google") => {
    setIsSigningIn(true);
    setError(null);
    // Open the popup synchronously (inside the click) so browsers don't block it.
    const preview = isPreviewEnv();
    const popup = preview ? window.open("about:blank", "ap-google-signin", "width=500,height=650") : null;
    try {
      const verifier = generateCodeVerifier();
      const challenge = await generateCodeChallenge(verifier);
      localStorage.setItem(CODE_VERIFIER_KEY, verifier);
      const body: Record<string, unknown> = { app_key: APP_KEY, provider, code_challenge: challenge, target: "web", env: preview ? "preview" : "production" };
      if (preview) body.app_path = "web-astro-prophecies";
      const response = await authPost("initiate", body);
      if (!response.ok) {
        popup?.close();
        localStorage.removeItem(CODE_VERIFIER_KEY);
        const errorBody = await response.json().catch(() => ({}));
        setError(errorBody.error || `Sign-in failed (${response.status})`);
        return;
      }
      const { auth_url } = await response.json();
      if (!preview) {
        localStorage.setItem(RETURN_PATH_KEY, window.location.pathname + window.location.search);
        window.location.href = auth_url;
        return;
      }
      if (!popup) {
        localStorage.removeItem(CODE_VERIFIER_KEY);
        setError("Pop-up blocked — please allow pop-ups for this site and try again.");
        return;
      }
      popup.location.href = auth_url;
      await new Promise<void>((resolve) => {
        const onMessage = async (event: MessageEvent) => {
          if (event.data?.type !== "rork_auth_callback") return;
          window.removeEventListener("message", onMessage);
          listenerRef.current = null;
          clearInterval(poll);
          if (event.data.code) await exchangeCode(event.data.code);
          resolve();
        };
        listenerRef.current = onMessage;
        window.addEventListener("message", onMessage);
        const poll = setInterval(() => {
          if (popup.closed) {
            clearInterval(poll);
            // Give a late postMessage a moment to land before giving up.
            setTimeout(() => {
              if (listenerRef.current === onMessage) {
                window.removeEventListener("message", onMessage);
                listenerRef.current = null;
                localStorage.removeItem(CODE_VERIFIER_KEY);
              }
              resolve();
            }, 800);
          }
        }, 500);
      });
    } catch (err) {
      popup?.close();
      setError(err instanceof Error ? err.message : "Sign-in failed");
      localStorage.removeItem(CODE_VERIFIER_KEY);
    } finally {
      setIsSigningIn(false);
    }
  }, [exchangeCode]);

  return (
    <AuthContext.Provider value={{ user, isLoading, isSigningIn, error, signIn, signOut, clearError, exchangeCode, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
