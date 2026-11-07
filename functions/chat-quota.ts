import { DurableObject } from "cloudflare:workers";

// One global instance ("global"). Stores only hashed identifiers, counters
// and timestamps for the free AI chat allowance, plus queued human-consult
// requests. Rows older than 30 days are purged on each write.

const DAY = 24 * 60 * 60 * 1000;
export const FREE_PROMPTS = 2;
export const FREE_MS = 3 * 60 * 1000;
const TR_PER_HOUR = 150; // AI translation batches per hashed IP per hour (cache hits are free)

type Session = { id: string; user_hash: string; ip_hash: string; started: number; ends_at: number; prompts: number };

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

export class ChatQuota extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_hash TEXT NOT NULL,
        ip_hash TEXT NOT NULL,
        started INTEGER NOT NULL,
        ends_at INTEGER NOT NULL,
        prompts INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_hash, started);
      CREATE INDEX IF NOT EXISTS sessions_ip ON sessions(ip_hash, started);
      CREATE TABLE IF NOT EXISTS credits (
        user_hash TEXT PRIMARY KEY,
        balance INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS tr_cache (
        lang TEXT NOT NULL,
        src TEXT NOT NULL,
        out TEXT NOT NULL,
        PRIMARY KEY (lang, src)
      );
      CREATE TABLE IF NOT EXISTS tr_rate (
        ip_hash TEXT NOT NULL,
        ts INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS tr_rate_ip ON tr_rate(ip_hash, ts);
      CREATE TABLE IF NOT EXISTS consult_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_hash TEXT NOT NULL,
        category TEXT,
        question TEXT,
        email TEXT,
        created INTEGER NOT NULL
      );
    `);
  }

  private latestFree(userHash: string, now: number): Session | null {
    const rows = this.ctx.storage.sql
      .exec<Session>("SELECT * FROM sessions WHERE user_hash = ? AND started > ? ORDER BY started DESC LIMIT 1", userHash, now - DAY)
      .toArray();
    return rows[0] ?? null;
  }

  private ipUsedByOther(ipHash: string, userHash: string, now: number): Session | null {
    const rows = this.ctx.storage.sql
      .exec<Session>("SELECT * FROM sessions WHERE ip_hash = ? AND user_hash != ? AND started > ? ORDER BY started ASC LIMIT 1", ipHash, userHash, now - DAY)
      .toArray();
    return rows[0] ?? null;
  }

  private credits(userHash: string): number {
    const r = this.ctx.storage.sql.exec<{ balance: number }>("SELECT balance FROM credits WHERE user_hash = ?", userHash).toArray();
    return r[0]?.balance ?? 0;
  }

  private view(userHash: string, ipHash: string, now: number) {
    const credits = this.credits(userHash);
    const s = this.latestFree(userHash, now);
    if (s) {
      const live = s.prompts < FREE_PROMPTS && now < s.ends_at;
      if (live) return { state: "active" as const, sessionId: s.id, promptsLeft: FREE_PROMPTS - s.prompts, endsAt: s.ends_at, credits };
      return { state: "used" as const, resetAt: s.started + DAY, credits };
    }
    const other = this.ipUsedByOther(ipHash, userHash, now);
    if (other) return { state: "ip_blocked" as const, resetAt: other.started + DAY, credits };
    return { state: "available" as const, promptsLeft: FREE_PROMPTS, minutes: FREE_MS / 60000, credits };
  }

  private purge(now: number) {
    this.ctx.storage.sql.exec("DELETE FROM sessions WHERE started < ?", now - 30 * DAY);
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const raw = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const now = Date.now();

    // Shared translation cache: page text is public UI copy, never user data.
    if (path === "/tr-get") {
      const lang = String(raw.lang ?? "");
      const texts = Array.isArray(raw.texts) ? (raw.texts as string[]) : [];
      const found: Record<string, string> = {};
      for (const t of texts) {
        const r = this.ctx.storage.sql.exec<{ out: string }>("SELECT out FROM tr_cache WHERE lang = ? AND src = ?", lang, t).toArray();
        if (r[0]) found[t] = r[0].out;
      }
      return json({ found });
    }
    if (path === "/tr-put") {
      const lang = String(raw.lang ?? "");
      const pairs = (raw.pairs ?? {}) as Record<string, string>;
      for (const [src, out] of Object.entries(pairs)) this.ctx.storage.sql.exec("INSERT OR REPLACE INTO tr_cache (lang, src, out) VALUES (?, ?, ?)", lang, src, out);
      return json({ ok: true });
    }
    if (path === "/tr-allow") {
      const ipHash = String(raw.ipHash ?? "");
      this.ctx.storage.sql.exec("DELETE FROM tr_rate WHERE ts < ?", now - 60 * 60 * 1000);
      const n = this.ctx.storage.sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM tr_rate WHERE ip_hash = ?", ipHash).toArray()[0]?.n ?? 0;
      if (n >= TR_PER_HOUR) return json({ ok: false });
      this.ctx.storage.sql.exec("INSERT INTO tr_rate (ip_hash, ts) VALUES (?, ?)", ipHash, now);
      return json({ ok: true });
    }

    const b = raw as Record<string, string>;
    const userHash = b.userHash;
    if (!userHash) return json({ error: "bad_request" }, 400);

    if (path === "/status") return json(this.view(userHash, b.ipHash, now));

    if (path === "/start") {
      const v = this.view(userHash, b.ipHash, now);
      if (v.state === "available") {
        const id = crypto.randomUUID();
        this.ctx.storage.sql.exec(
          "INSERT INTO sessions (id, user_hash, ip_hash, started, ends_at, prompts) VALUES (?, ?, ?, ?, ?, 0)",
          id, userHash, b.ipHash, now, now + FREE_MS,
        );
        this.purge(now);
        return json(this.view(userHash, b.ipHash, now));
      }
      if (v.state === "ip_blocked") {
        return json({ ...v, error: "ip_blocked", message: "Same IP used already today, come back after 24 hrs or purchase credits." }, 403);
      }
      return json(v);
    }

    if (path === "/consume") {
      const rows = this.ctx.storage.sql.exec<Session>("SELECT * FROM sessions WHERE id = ? AND user_hash = ?", b.sessionId ?? "", userHash).toArray();
      const s = rows[0];
      if (s && s.prompts < FREE_PROMPTS && now < s.ends_at) {
        this.ctx.storage.sql.exec("UPDATE sessions SET prompts = prompts + 1 WHERE id = ?", s.id);
        return json({ state: "active", sessionId: s.id, promptsLeft: FREE_PROMPTS - s.prompts - 1, endsAt: s.ends_at, credits: this.credits(userHash), paidWith: "free" });
      }
      const credits = this.credits(userHash);
      if (credits > 0) {
        this.ctx.storage.sql.exec("UPDATE credits SET balance = balance - 1 WHERE user_hash = ?", userHash);
        return json({ state: "credits", credits: credits - 1, paidWith: "credit" });
      }
      const reason = s && now >= s.ends_at ? "time" : "prompts";
      return json({ error: "credits_needed", reason, message: "Your free session has ended. Credits are needed to continue.", ...this.view(userHash, "", now) }, 402);
    }

    if (path === "/refund") {
      const rows = this.ctx.storage.sql.exec<Session>("SELECT * FROM sessions WHERE id = ? AND user_hash = ?", b.sessionId ?? "", userHash).toArray();
      if (rows[0] && rows[0].prompts > 0) this.ctx.storage.sql.exec("UPDATE sessions SET prompts = prompts - 1 WHERE id = ?", rows[0].id);
      const s = this.latestFree(userHash, now);
      return s ? json({ promptsLeft: FREE_PROMPTS - s.prompts, endsAt: s.ends_at }) : json({});
    }

    if (path === "/request") {
      this.ctx.storage.sql.exec(
        "INSERT INTO consult_requests (user_hash, category, question, email, created) VALUES (?, ?, ?, ?, ?)",
        userHash, b.category ?? "", b.question ?? "", b.email ?? "", now,
      );
      this.ctx.storage.sql.exec("DELETE FROM consult_requests WHERE created < ?", now - 90 * DAY);
      return json({ ok: true, queued: true });
    }

    return json({ error: "not found" }, 404);
  }
}
