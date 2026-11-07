// Converting a civil birth time into an exact UTC instant.

export type TzMode = "zone" | "lmt" | "offset";

export interface BirthInput {
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  timeUnknown: boolean;
  place: string;
  lat: number;
  lon: number;
  tz: string; // IANA zone
  tzMode: TzMode;
  offsetMinutes?: number; // for tzMode "offset"
}

/** Offset (minutes east of UTC) of an IANA zone at a given instant, using the browser's tz database. */
export function zoneOffsetMinutes(tz: string, utcMs: number): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const parts: Record<string, number> = {};
  for (const p of dtf.formatToParts(new Date(utcMs))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}

export function parseLocal(date: string, time: string): { y: number; m: number; d: number; h: number; mi: number; s: number } {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi, s] = (time || "12:00").split(":").map(Number);
  return { y, m, d, h: h || 0, mi: mi || 0, s: s || 0 };
}

function utcFromParts(y: number, m: number, d: number, h: number, mi: number, s = 0): number {
  const dt = new Date(0);
  dt.setUTCFullYear(y, m - 1, d);
  dt.setUTCHours(h, mi, s, 0);
  return dt.getTime();
}

export interface ResolvedTime {
  utc: Date;
  offsetMinutes: number;
  offsetLabel: string;
  modeLabel: string;
}

export function formatOffset(mins: number): string {
  const sign = mins >= 0 ? "+" : "−";
  const a = Math.round(Math.abs(mins));
  const h = Math.floor(a / 60);
  const m = a % 60;
  return `UTC${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function resolveBirthTime(b: BirthInput): ResolvedTime {
  const { y, m, d, h, mi, s } = parseLocal(b.date, b.timeUnknown ? "12:00" : b.time);
  const naive = utcFromParts(y, m, d, h, mi, s);
  let offset: number;
  let modeLabel: string;
  if (b.tzMode === "lmt") {
    offset = (b.lon / 15) * 60;
    modeLabel = "Local Mean Time (from longitude)";
  } else if (b.tzMode === "offset") {
    offset = b.offsetMinutes ?? 0;
    modeLabel = "Manual offset";
  } else {
    offset = zoneOffsetMinutes(b.tz, naive);
    offset = zoneOffsetMinutes(b.tz, naive - offset * 60000);
    modeLabel = `${b.tz} (historical rules from tz database)`;
  }
  return { utc: new Date(naive - offset * 60000), offsetMinutes: offset, offsetLabel: formatOffset(offset), modeLabel };
}

export function encodeBirth(b: BirthInput): string {
  const p = new URLSearchParams({
    n: b.name, d: b.date, t: b.time, u: b.timeUnknown ? "1" : "0", p: b.place,
    la: b.lat.toFixed(4), lo: b.lon.toFixed(4), z: b.tz, zm: b.tzMode,
  });
  if (b.tzMode === "offset") p.set("o", String(b.offsetMinutes ?? 0));
  return p.toString();
}

export function decodeBirth(search: string): BirthInput | null {
  const p = new URLSearchParams(search);
  const date = p.get("d");
  const lat = Number(p.get("la"));
  const lon = Number(p.get("lo"));
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const tzMode = (p.get("zm") as TzMode) || "zone";
  return {
    name: p.get("n") || "",
    date,
    time: p.get("t") || "12:00",
    timeUnknown: p.get("u") === "1",
    place: p.get("p") || "",
    lat, lon,
    tz: p.get("z") || "UTC",
    tzMode: ["zone", "lmt", "offset"].includes(tzMode) ? tzMode : "zone",
    offsetMinutes: p.get("o") ? Number(p.get("o")) : undefined,
  };
}

export function formatDate(d: Date, tz?: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: tz }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-GB", opts).format(d);
  }
}

export function formatTime(d: Date, tz?: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  }
}
