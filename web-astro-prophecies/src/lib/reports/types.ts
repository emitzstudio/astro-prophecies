import type { ChartBody } from "@/components/charts/ChartView";
import type { BirthInput } from "@/lib/astro/time";
import type { ChartData } from "@/lib/astro/engine";

import type { TierId } from "@/config/reports";
export type { TierId };

export interface ReportCtx {
  birth: BirthInput;
  chart: ChartData;
  now: Date;
}

export interface ChartSpec { title: string; sub?: string; asc: number; bodies: ChartBody[]; first?: string; style?: "north" | "south" }
export interface KundliSpec { title: string; sub?: string; asc: number; /** value for each sign 0..11 */ values: number[]; /** stars (1 to 5) for each sign */ stars?: number[]; color?: string; high?: number; low?: number }
export type Block =
  | { k: "h"; text: string }
  | { k: "p"; text: string; small?: boolean }
  | { k: "list"; items: string[] }
  | { k: "kv"; rows: [string, string][] }
  | { k: "table"; head: string[]; rows: (string | number)[][]; small?: boolean; align?: ("l" | "r" | "c")[] }
  | { k: "charts"; items: ChartSpec[] }
  | { k: "tags"; items: { tag: string; text: string }[] }
  | { k: "loshu"; counts: number[]; label?: string }
  | { k: "bars"; title: string; labels: string[]; values: number[]; max?: number; mark?: number; colors?: string[]; stars?: number[] }
  | { k: "kundli"; items: KundliSpec[] }
  | { k: "note"; text: string }
  | { k: "synth"; title: string; text: string };

export interface ReportPage { title: string; kicker?: string; blocks: Block[]; section?: string }
