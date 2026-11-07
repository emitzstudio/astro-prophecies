import { DurableObject } from "cloudflare:workers";

// One instance PER signed-in user (DO id = HMAC hash of the Google account id),
// so one person's saved charts and journals are physically separate from
// everyone else's. Only the owner's verified sign-in can reach their instance.

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

/** Keys a user may store, with a size cap (bytes of JSON) for each. */
export const VAULT_KEYS: Record<string, number> = {
  charts: 400_000,
  "tarot.saved": 100_000,
  "tarot.journal": 300_000,
  "prashna.log": 200_000,
  "match.saved": 200_000,
  "finder.saved": 200_000,
};

export class UserVault extends DurableObject {
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS items (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated INTEGER NOT NULL
      );
    `);
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const body = (await request.json().catch(() => ({}))) as { key?: unknown; value?: unknown };

    if (path === "/all") {
      const rows = this.ctx.storage.sql.exec<{ key: string; value: string; updated: number }>("SELECT key, value, updated FROM items").toArray();
      const values: Record<string, unknown> = {};
      for (const r of rows) {
        try { values[r.key] = JSON.parse(r.value); } catch { /* skip corrupt row */ }
      }
      return json({ values });
    }

    if (path === "/put") {
      const key = typeof body.key === "string" ? body.key : "";
      const cap = VAULT_KEYS[key];
      if (!cap) return json({ error: "bad_key" }, 400);
      if (!Array.isArray(body.value)) return json({ error: "bad_value" }, 400);
      const text = JSON.stringify(body.value);
      if (text.length > cap) return json({ error: "too_large", message: "That is more than an account can store here. Delete a few old items and try again." }, 413);
      const now = Date.now();
      this.ctx.storage.sql.exec(
        "INSERT INTO items (key, value, updated) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated",
        key, text, now,
      );
      return json({ ok: true, updated: now });
    }

    if (path === "/wipe") {
      this.ctx.storage.sql.exec("DELETE FROM items");
      return json({ ok: true });
    }

    return json({ error: "not found" }, 404);
  }
}
