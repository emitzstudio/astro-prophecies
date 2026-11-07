// Astro Prophecies backend — AI astrologer chat quota + human consult queue.
//
// Privacy: we never store raw IP addresses or raw Google account ids. Both are
// HMAC-SHA256 hashed with a server-side salt before they reach storage. Chat
// message text is NOT stored; only counters and timestamps.
// Saved charts and journals live in a per-account UserVault (see user-vault.ts),
// reachable only with that account's verified Google sign-in.
//
// Rules (enforced here, never in the browser):
//   • A Google sign-in is required.
//   • Each Google account gets one free AI session per rolling 24 h:
//     8 prompts or 8 minutes, whichever ends first.
//   • If the same IP already started a free session with a DIFFERENT Google
//     account in the last 24 h, the free session is refused.
//   • After the free allowance, paid credits are needed (purchase flow TBD).

export { ChatQuota } from "./chat-quota";
export { UserVault } from "./user-vault";
export { UsageLog } from "./usage-log";
export { VisitorCounter } from "./visitor-counter";

type Env = {
  DO: Fetcher;
  EXPO_PUBLIC_TOOLKIT_URL?: string;
  EXPO_PUBLIC_RORK_TOOLKIT_SECRET_KEY?: string;
  RORK_AUTH_SECRET_KEY?: string;
  CHAT_HASH_SALT?: string;
  RESEND_API_KEY?: string;
};

const ADMIN_EMAIL = "astroprophecies@gmail.com";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

/** Best-effort email to the site admin; the request is already saved either way. */
async function emailAdmin(env: Env, category: string, question: string, userEmail: string): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Astro Prophecies <onboarding@resend.dev>",
        to: [ADMIN_EMAIL],
        subject: "New human astrologer consultation request",
        html: `<p>A visitor queued a request for a human astrologer.</p><p><b>Topic:</b> ${esc(category || "(none)")}<br><b>Question:</b> ${esc(question || "(none)")}<br><b>Reply to:</b> ${userEmail ? esc(userEmail) : "(visitor did not ask to be emailed)"}</p>`,
      }),
    });
    return r.ok;
  } catch { return false; }
}

const MODELS = ["anthropic/claude-haiku-5.5", "google/gemini-3.8-flash"];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function hmac(salt: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(salt), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function clientIp(req: Request): string {
  const cf = req.headers.get("CF-Connecting-IP");
  if (cf) return cf.trim();
  const xff = req.headers.get("X-Forwarded-For");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("X-Real-IP")?.trim() || "unknown";
}

async function quota(env: Env, path: string, body: unknown): Promise<Response> {
  const r = new Request(`https://internal${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Rork-DO-Class": "ChatQuota", "X-Rork-DO-Id": "global" },
    body: JSON.stringify(body),
  });
  return env.DO.fetch(r);
}

const SYSTEM_PROMPT = `You are the AI astrologer of Astro Prophecies — an AI, not a human, and you say so if asked.
You INTERPRET a birth chart that the app has already calculated with an astronomical engine. Rules:
- Whenever you address the user by name (the Name line in the CHART block), always add "Ji" after the name, for example "Vinod Ji". Greet with "Namaste Ji" or "Namaste Vinod Ji" with no comma after Namaste. If no name is given, say "Namaste Ji".
- Use ONLY the chart data in the CHART block. Never compute, guess or alter planetary positions, houses, nakshatras or dasha dates. If something needed is missing (for example the birth time is unknown, so Lagna and houses are unavailable), say so plainly and work with what is there.
- Speak as traditional astrology says ("traditionally", "classical texts associate…"), never as certainty. Astrology is for reflection, not fact.
- Never predict death, accidents, serious illness, divorce dates or other frightening events. Never diagnose health, or give legal, medical, investment or financial advice — suggest a qualified professional.
- No fear selling. Suggest free remedies first (prayer or mantra, charity, discipline, service, routine). Gemstones or paid rituals are optional and never "required". Never suggest black magic, curses, spells against others or anything harmful.
- Do not make claims about another real person unless the user supplied their birth data, and then only gently.
- If the user seems in crisis or mentions self-harm, respond with care and urge them to contact local emergency services or a helpline right away.
- Be warm, clear and concise: 90–220 words, short paragraphs, cite the chart factors you used (e.g. "Moon in Rohini, 7th house"). End with one practical, kind suggestion.
- Reply in the user's language when it is given.`;

type Msg = { role: "user" | "assistant"; content: string };

const PERSONA_RULES = `PERSONA: The user picked the AI astrologer character below. Speak in that character's warm voice and draw mainly on its methods, but every rule above still applies. You are still an AI: never claim to be a real human, never claim a deity, spirit or supernatural power speaks through you, and never claim personal experiences.`;

async function askModel(env: Env, chart: string, category: string, lang: string, history: Msg[], persona = ""): Promise<string> {
  const base = env.EXPO_PUBLIC_TOOLKIT_URL || "https://toolkit.rork.com";
  const key = env.EXPO_PUBLIC_RORK_TOOLKIT_SECRET_KEY;
  if (!base || !key) throw new Error("AI is not configured");
  const messages = [
    { role: "system", content: `${SYSTEM_PROMPT}${persona ? `\n\n${PERSONA_RULES}\nCHARACTER: ${persona}` : ""}\n\nQUESTION AREA: ${category}\nUSER LANGUAGE: ${lang}\n\nCHART (calculated by the app — do not recalculate):\n${chart}` },
    ...history,
  ];
  let lastErr = "";
  for (const model of MODELS) {
    try {
      const r = await fetch(`${base}/v2/vercel/v1/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, max_tokens: 700, temperature: 0.6 }),
      });
      if (!r.ok) {
        lastErr = `${model} ${r.status}`;
        continue;
      }
      const data = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return text;
      lastErr = `${model} empty`;
    } catch (e) {
      lastErr = `${model} ${(e as Error).message}`;
    }
  }
  console.error("AI failed", lastErr);
  throw new Error("The astrologer is unavailable right now. Please try again in a moment.");
}

/* ───── Page translation (machine translation of public UI copy, cached globally) ───── */

const TR_LANGS: Record<string, string> = { hi: "Hindi", bn: "Bengali", mr: "Marathi", gu: "Gujarati", pa: "Punjabi (Gurmukhi)", ta: "Tamil", te: "Telugu" };

function trPrompt(langName: string) {
  return `You translate the English interface text of an Indian astrology website into ${langName}.
Rules:
- Return ONLY JSON: {"t": ["...", ...]} with exactly one translation per input string, same order.
- Natural, simple, respectful ${langName} as used on Indian websites. Use the standard ${langName} script.
- Jyotish terms use their traditional Indian names in ${langName} script (Lagna, Rashi, Nakshatra, Tithi, Dasha, Yoga, Muhurta, Rahu Kalam, Choghadiya, planet and sign names, e.g. Jupiter → Guru/Brihaspati as customary).
- Keep placeholders like {1} {2} {p1} exactly (they stand for numbers and personal names), keep symbols (° ′ · — → %), URLs, emails, and the brand "Astro Prophecies" unchanged. Keep two-letter planet codes (Su, Mo, Ma, Me, Ju, Ve, Sa, Ra, Ke) unchanged.
- Book titles and Latin licence names (CC BY-SA 4.0, Wikimedia Commons) stay as they are.
- Do not leave ordinary English words in the output. Transliterate or translate product, feature and menu names into ${langName} script: Studio, Software, Match Making, Business, B2B, KP, BaZi, Jyotish, Nadi, Vastu, Tarot, Kundli, Varshaphal, Lal Kitab, Prashna, Horary, Chalit, Shodashavarga, Mahadasha, Vimshottari and similar technical terms are all written in ${langName} script (e.g. "Jyotish Studio" -> the Jyotish word plus "Studio" in script; "KP" -> its script form; "Open software" -> "open the software" in ${langName}). Only the brand "Astro Prophecies", placeholders, planet codes, URLs, and licence names stay in Latin letters.
- Do not add or remove meaning; no notes.`;
}

async function translateBatch(env: Env, lang: string, texts: string[]): Promise<string[] | null> {
  const base = env.EXPO_PUBLIC_TOOLKIT_URL || "https://toolkit.rork.com";
  const key = env.EXPO_PUBLIC_RORK_TOOLKIT_SECRET_KEY;
  if (!key) return null;
  for (const model of MODELS) {
    try {
      const r = await fetch(`${base}/v2/vercel/v1/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 6000,
          messages: [{ role: "system", content: trPrompt(TR_LANGS[lang]) }, { role: "user", content: JSON.stringify(texts) }],
        }),
      });
      if (!r.ok) continue;
      const data = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = data.choices?.[0]?.message?.content ?? "";
      const m = raw.match(/\{[\s\S]*\}/);
      if (!m) continue;
      const parsed = JSON.parse(m[0]) as { t?: unknown };
      if (Array.isArray(parsed.t) && parsed.t.length === texts.length && parsed.t.every((x) => typeof x === "string")) return parsed.t as string[];
    } catch {
      /* try next model */
    }
  }
  return null;
}

async function trDo(env: Env, path: string, body: unknown) {
  const r = await quota(env, path, body);
  return (await r.json()) as Record<string, unknown>;
}

async function handleTranslate(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { lang?: unknown; texts?: unknown };
  const lang = typeof body.lang === "string" ? body.lang : "";
  if (!TR_LANGS[lang]) return json({ error: "bad_request" }, 400);
  const texts = Array.isArray(body.texts) ? body.texts.filter((t): t is string => typeof t === "string" && t.length > 0 && t.length <= 800).slice(0, 60) : [];
  if (!texts.length) return json({ translations: {} });
  const cacheLang = `${lang}.v2`; // v2: product and feature names are now written in the target script
  const got = await trDo(env, "/tr-get", { lang: cacheLang, texts });
  const found = (got.found ?? {}) as Record<string, string>;
  const missing = texts.filter((t) => !(t in found));
  if (missing.length) {
    const salt = env.CHAT_HASH_SALT || env.RORK_AUTH_SECRET_KEY || "astro-prophecies-dev-salt";
    const ipHash = await hmac(salt, `ip:${clientIp(request)}`);
    const allow = await trDo(env, "/tr-allow", { ipHash });
    if (!allow.ok) return json({ translations: found, limited: true });
    const fresh: Record<string, string> = {};
    for (let i = 0; i < missing.length; i += 30) {
      const chunk = missing.slice(i, i + 30);
      const out = await translateBatch(env, lang, chunk);
      if (out) chunk.forEach((t, k) => { fresh[t] = out[k]; });
    }
    if (Object.keys(fresh).length) {
      await trDo(env, "/tr-put", { lang: cacheLang, pairs: fresh });
      Object.assign(found, fresh);
    }
  }
  return json({ translations: found });
}

const clip = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/ping") return json({ ok: true, now: new Date().toISOString() });

    if (path === "/translate" && request.method === "POST") return handleTranslate(request, env);

    // Sign-in relay: browsers on the live domain can be blocked by CORS when calling the auth
    // service directly, so the site falls back to this server-to-server relay.
    if (path.startsWith("/auth-relay/")) {
      const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      const op = path.slice("/auth-relay/".length);
      if (request.method !== "POST" || !["initiate", "token", "refresh"].includes(op)) return new Response("not found", { status: 404, headers: cors });
      const r = await fetch(`https://api.rork.com/oauth/${op}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: await request.text() });
      return new Response(r.body, { status: r.status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }

    // Public anonymous visitor counter (no sign-in needed).
    if (path === "/visitors" || path === "/visitors/visit") {
      const b = path === "/visitors/visit" && request.method === "POST" ? await request.text() : "{}";
      const r = await env.DO.fetch(new Request(`https://internal${path === "/visitors" ? "/stats" : "/visit"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Rork-DO-Class": "VisitorCounter", "X-Rork-DO-Id": "global" },
        body: b,
      }));
      return new Response(r.body, { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }

    if (!path.startsWith("/chat/") && !path.startsWith("/consult/") && !path.startsWith("/vault") && !path.startsWith("/usage/")) return json({ error: "not found" }, 404);

    const userId = request.headers.get("X-Rork-User-Id");
    if (!userId) return json({ error: "sign_in_required", message: "Please sign in with Google to continue." }, 401);

    // Human-consultation routes are open to the administrator account only.
    if (path.startsWith("/consult/")) {
      const mail = (request.headers.get("X-Rork-User-Email") || "").trim().toLowerCase();
      if (mail !== "vshnoooo@gmail.com") return json({ error: "unauthorized", message: "This section is open to the administrator only." }, 401);
    }

    // Usage log: any signed-in account may append its own events; only the administrator may read or clear.
    if (path.startsWith("/usage/")) {
      const mail = (request.headers.get("X-Rork-User-Email") || "").trim().toLowerCase();
      const udo = (op: string, payload: unknown) => env.DO.fetch(new Request(`https://internal${op}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Rork-DO-Class": "UsageLog", "X-Rork-DO-Id": "global" },
        body: JSON.stringify(payload),
      }));
      const out = (r: Response) => new Response(r.body, { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      if (path === "/usage/record" && request.method === "POST") {
        const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        return out(await udo("/record", { uid: userId, email: mail, name: clip(request.headers.get("X-Rork-User-Name"), 120), items: b.items }));
      }
      if (mail !== "vshnoooo@gmail.com") return json({ error: "unauthorized", message: "This section is open to the administrator only." }, 401);
      if (path === "/usage/report") return out(await udo("/report", { days: Number(new URL(request.url).searchParams.get("days")) || 30 }));
      if (path === "/usage/clear" && request.method === "POST") return out(await udo("/clear", {}));
      return json({ error: "not found" }, 404);
    }

    const salt = env.CHAT_HASH_SALT || env.RORK_AUTH_SECRET_KEY || "astro-prophecies-dev-salt";
    const userHash = await hmac(salt, `user:${userId}`);
    const ipHash = await hmac(salt, `ip:${clientIp(request)}`);
    const body = request.method === "POST" ? ((await request.json().catch(() => ({}))) as Record<string, unknown>) : {};

    // Private per-user storage (saved charts, journals). Each account has its own Durable Object.
    if (path.startsWith("/vault")) {
      const op = path === "/vault" && request.method === "GET" ? "/all" : path === "/vault/put" && request.method === "POST" ? "/put" : path === "/vault/wipe" && request.method === "POST" ? "/wipe" : null;
      if (!op) return json({ error: "not found" }, 404);
      const r = await env.DO.fetch(new Request(`https://internal${op}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Rork-DO-Class": "UserVault", "X-Rork-DO-Id": userHash },
        body: JSON.stringify(body),
      }));
      return new Response(r.body, { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }

    if (path === "/chat/status" && request.method === "GET") {
      return quota(env, "/status", { userHash, ipHash });
    }

    if (path === "/chat/start" && request.method === "POST") {
      return quota(env, "/start", { userHash, ipHash });
    }

    if (path === "/chat/message" && request.method === "POST") {
      const sessionId = clip(body.sessionId, 64);
      const chart = clip(body.chart, 5000);
      const category = clip(body.category, 160) || "General";
      const persona = clip(body.persona, 400);
      const lang = clip(body.lang, 20) || "English";
      const raw = Array.isArray(body.messages) ? (body.messages as unknown[]) : [];
      const history: Msg[] = raw
        .filter((m): m is Msg => !!m && typeof m === "object" && ((m as Msg).role === "user" || (m as Msg).role === "assistant") && typeof (m as Msg).content === "string")
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));
      if (!history.length || history[history.length - 1].role !== "user") return json({ error: "bad_request", message: "Ask a question first." }, 400);
      if (!chart) return json({ error: "bad_request", message: "Birth chart is missing." }, 400);

      const consumed = await quota(env, "/consume", { userHash, sessionId });
      const c = (await consumed.json()) as Record<string, unknown>;
      if (!consumed.ok) return json(c, consumed.status);
      try {
        const reply = await askModel(env, chart, category, lang, history, persona);
        return json({ reply, ...c });
      } catch (e) {
        const refunded = await quota(env, "/refund", { userHash, sessionId });
        const r = (await refunded.json()) as Record<string, unknown>;
        return json({ error: "ai_unavailable", message: (e as Error).message, ...r }, 502);
      }
    }

    if (path === "/consult/request" && request.method === "POST") {
      const email = body.notify === true ? clip(request.headers.get("X-Rork-User-Email"), 200) : "";
      const category = clip(body.category, 160);
      const question = clip(body.question, 1000);
      const res = await quota(env, "/request", { userHash, category, question, email });
      if (res.ok) await emailAdmin(env, category, question, email);
      return res;
    }

    return json({ error: "not found" }, 404);
  },
} satisfies ExportedHandler<Env>;
