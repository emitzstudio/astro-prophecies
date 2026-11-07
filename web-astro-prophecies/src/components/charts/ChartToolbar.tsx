import { AYANAMSA_LABELS, HOUSE_LABELS, type Ayanamsa, type ChartSettings, type HouseSystem, type NodeType } from "@/lib/astro/engine";
import { type ChartStyle } from "./ChartView";
import { ChartStyleSelect } from "./ChartStyleSelect";

interface Props {
  style: ChartStyle;
  onStyle: (s: ChartStyle) => void;
  settings?: ChartSettings;
  onSettings?: (s: ChartSettings) => void;
  styles?: ChartStyle[];
  lockAyanamsa?: boolean;
  /** Extra control pinned to the right end of the bar. */
  extra?: React.ReactNode;
}

export function ChartToolbar({ style, onStyle, settings, onSettings, styles, lockAyanamsa, extra }: Props) {
  const sel = "rounded-lg border border-gold/40 bg-cosmic-deep/60 px-3 py-2 text-sm text-cream focus:border-gold focus:outline-none";
  return (
    <div className="band-cosmic border-y border-gold/25">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <label className="flex flex-1 items-center gap-2 text-xs text-cream/70">
          <span className="sr-only sm:not-sr-only">Chart style</span>
          <ChartStyleSelect value={style} onChange={onStyle} styles={styles} />
        </label>
        {settings && onSettings && (
          <div className="flex flex-wrap items-center gap-2">
            {!lockAyanamsa && (
              <label className="flex items-center gap-2 text-xs text-cream/70">
                <span className="sr-only sm:not-sr-only">Ayanamsa</span>
                <select className={sel} value={settings.ayanamsa} onChange={(e) => onSettings({ ...settings, ayanamsa: e.target.value as Ayanamsa })}>
                  {(Object.keys(AYANAMSA_LABELS) as Ayanamsa[]).map((a) => <option key={a} value={a}>{AYANAMSA_LABELS[a]}</option>)}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 text-xs text-cream/70">
              <span className="sr-only sm:not-sr-only">Houses</span>
              <select className={sel} value={settings.houses} onChange={(e) => onSettings({ ...settings, houses: e.target.value as HouseSystem })}>
                {(Object.keys(HOUSE_LABELS) as HouseSystem[]).map((h) => <option key={h} value={h}>{HOUSE_LABELS[h]}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-cream/70">
              <span className="sr-only sm:not-sr-only">Nodes</span>
              <select className={sel} value={settings.node} onChange={(e) => onSettings({ ...settings, node: e.target.value as NodeType })}>
                <option value="mean">Mean node</option>
                <option value="true">True node</option>
              </select>
            </label>
          </div>
        )}
        {extra && <div className="ml-auto">{extra}</div>}
      </div>
    </div>
  );
}
