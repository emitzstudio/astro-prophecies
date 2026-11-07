import type { ReportCtx, ReportPage, TierId } from "./types";
import { buildNatalSections, SAMPLE_PAGE_TITLE } from "./natal";
import { tierOf, type ReportId } from "@/config/reports";

export interface Report {
  id: ReportId; title: string; subtitle: string; name: string; tier: TierId; sample: boolean;
  /** Content pages after the cover, title page and contents (pages 1 to 3). */
  pages: ReportPage[];
  /** Sections with the page number of their first page, in the full report. */
  contents: { title: string; page: number; pages: { title: string; page: number }[] }[];
  fullPages: number;
}

export function buildReport(id: ReportId, tier: TierId, x: ReportCtx, o: { sample?: boolean } = {}): Report {
  if (id !== "natal") throw new Error("This report is not built yet");
  const secs = buildNatalSections(x, tier);
  let page = 4;
  const contents = secs.map((s) => {
    const row = { title: s.title, page, pages: s.pages.map((p, i) => ({ title: p.title, page: page + i })) };
    page += s.pages.length;
    return row;
  });
  const all = secs.flatMap((s) => s.pages.map((p) => ({ ...p, section: s.title })));
  const pages = o.sample ? all.filter((p) => p.title === SAMPLE_PAGE_TITLE) : all;
  return { id, title: "Natal Chart Report", subtitle: `${tierOf(tier).name} edition`, name: x.birth.name || "Guest", tier, sample: !!o.sample, pages, contents, fullPages: all.length + 3 };
}
