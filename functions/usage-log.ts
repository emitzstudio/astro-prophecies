import { DurableObject } from "cloudflare:workers";

// One global instance. Stores sign-in / sign-out events and active seconds per site section
// for SIGNED-IN accounts only (anonymous visitors are never tracked). Read access is limited to
// the administrator by the Worker; entries older than 120 days are deleted.

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const DAY = 86_400_000;

export class UsageLog extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,
        uid TEXT NOT NULL,
        email TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL,
        section TEXT NOT NULL DEFAULT '',
        secs INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS events_ts ON events(ts);
    `);
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const sql = this.ctx.storage.sql;

    if (path === "/record") {
      const uid = String(body.uid ?? "").slice(0, 80);
      const email = String(body.email ?? "").slice(0, 200).toLowerCase();
      const name = String(body.name ?? "").slice(0, 120);
      const now = Date.now();
      const items = Array.isArray(body.items) ? (body.items as Record<string, unknown>[]).slice(0, 40) : [];
      if (!uid || !email) return json({ error: "bad_request" }, 400);
      for (const it of items) {
        const type = it.type === "login" || it.type === "logout" || it.type === "time" ? it.type : null;
        if (!type) continue;
        const secs = type === "time" ? Math.max(0, Math.min(3600, Math.round(Number(it.secs) || 0))) : 0;
        if (type === "time" && secs < 1) continue;
        sql.exec("INSERT INTO events (ts, uid, email, name, type, section, secs) VALUES (?,?,?,?,?,?,?)",
          now, uid, email, name, type, String(it.section ?? "").slice(0, 80), secs);
      }
      sql.exec("DELETE FROM events WHERE ts < ?", now - 120 * DAY);
      return json({ ok: true });
    }

    if (path === "/report") {
      const days = Math.max(1, Math.min(120, Number(body.days) || 30));
      const since = Date.now() - days * DAY;
      const rows = sql.exec<{ email: string; name: string; type: string; section: string; secs: number; ts: number }>(
        "SELECT email, name, type, section, secs, ts FROM events WHERE ts >= ? ORDER BY ts ASC", since).toArray();
      const users: Record<string, { email: string; name: string; logins: number; logouts: number; totalSecs: number; lastSeen: number; sections: Record<string, number> }> = {};
      const sections: Record<string, number> = {};
      const byDay: Record<string, number> = {};
      let totalSecs = 0;
      for (const r of rows) {
        const u = (users[r.email] ??= { email: r.email, name: r.name, logins: 0, logouts: 0, totalSecs: 0, lastSeen: 0, sections: {} });
        if (r.name) u.name = r.name;
        u.lastSeen = Math.max(u.lastSeen, r.ts);
        if (r.type === "login") u.logins++;
        else if (r.type === "logout") u.logouts++;
        else {
          u.totalSecs += r.secs; totalSecs += r.secs;
          u.sections[r.section || "Other"] = (u.sections[r.section || "Other"] ?? 0) + r.secs;
          sections[r.section || "Other"] = (sections[r.section || "Other"] ?? 0) + r.secs;
          const d = new Date(r.ts).toISOString().slice(0, 10);
          byDay[d] = (byDay[d] ?? 0) + r.secs;
        }
      }
      const log = rows.filter((r) => r.type !== "time").slice(-150).reverse().map((r) => ({ ts: r.ts, email: r.email, name: r.name, type: r.type }));
      return json({
        days, totalSecs,
        users: Object.values(users).sort((a, b) => b.lastSeen - a.lastSeen),
        sections: Object.entries(sections).map(([name, secs]) => ({ name, secs })).sort((a, b) => b.secs - a.secs),
        byDay: Object.entries(byDay).map(([day, secs]) => ({ day, secs })),
        log,
      });
    }

    if (path === "/clear") { sql.exec("DELETE FROM events"); return json({ ok: true }); }
    return json({ error: "not found" }, 404);
  }
}
