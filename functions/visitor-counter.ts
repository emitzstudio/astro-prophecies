import { DurableObject } from "cloudflare:workers";

// Anonymous visitor counter. Stores only a random per-browser id (no IP, no account, no personal data).
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });

export class VisitorCounter extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS visitors (id TEXT PRIMARY KEY, first INTEGER NOT NULL, last_day TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, visitors INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER NOT NULL);
    `);
  }
  private stats() {
    const sql = this.ctx.storage.sql;
    const day = new Date().toISOString().slice(0, 10);
    const uniq = sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM visitors").one().n;
    const visits = sql.exec<{ v: number }>("SELECT v FROM meta WHERE k='visits'").toArray()[0]?.v ?? 0;
    const today = sql.exec<{ visitors: number }>("SELECT visitors FROM daily WHERE day=?", day).toArray()[0]?.visitors ?? 0;
    return { visitors: uniq, visits, today };
  }
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const sql = this.ctx.storage.sql;
    if (path === "/visit") {
      const b = (await request.json().catch(() => ({}))) as { id?: unknown };
      const id = typeof b.id === "string" && /^[a-z0-9-]{12,64}$/i.test(b.id) ? b.id : "";
      if (id) {
        const day = new Date().toISOString().slice(0, 10);
        const row = sql.exec<{ last_day: string }>("SELECT last_day FROM visitors WHERE id=?", id).toArray()[0];
        if (!row) {
          sql.exec("INSERT INTO visitors (id, first, last_day) VALUES (?,?,?)", id, Date.now(), day);
          sql.exec("INSERT INTO daily (day, visitors) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET visitors=visitors+1", day);
          sql.exec("INSERT INTO meta (k,v) VALUES ('visits',1) ON CONFLICT(k) DO UPDATE SET v=v+1");
        } else if (row.last_day !== day) {
          sql.exec("UPDATE visitors SET last_day=? WHERE id=?", day, id);
          sql.exec("INSERT INTO daily (day, visitors) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET visitors=visitors+1", day);
          sql.exec("INSERT INTO meta (k,v) VALUES ('visits',1) ON CONFLICT(k) DO UPDATE SET v=v+1");
        }
      }
    }
    return json(this.stats());
  }
}
