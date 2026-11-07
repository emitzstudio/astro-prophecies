import { Link } from "react-router-dom";
import * as NM from "@radix-ui/react-navigation-menu";
import { CHAKRAS, chakraHref, chakraLabel, type ChakraLink } from "@/data/chakras";
import { cn } from "@/lib/utils";

function Cell({ item, menu, onPick }: { item?: ChakraLink; menu?: boolean; onPick?: () => void }) {
  if (!item) return <span />;
  const className = "flex items-start justify-between gap-3 rounded-md px-2 py-1.5 text-[14px] font-normal leading-snug text-plum/90 outline-none transition-colors hover:text-saffron-deep focus-visible:ring-2 focus-visible:ring-saffron";
  const link = (
    <Link
      to={chakraHref(item)}
      id={menu ? undefined : item.slug}
      title={item.studio ? undefined : "Listed, not drawn yet"}
      onClick={onPick}
      className={cn(className, "scroll-mt-28")}
    >
      <span className="min-w-0">{chakraLabel(item)}</span>
      <span aria-hidden className="shrink-0 text-gold">→</span>
    </Link>
  );
  return menu ? <NM.Link asChild>{link}</NM.Link> : link;
}

/** Names in columns that read down each column in turn: 2 on the Chakras page, 4 inside the menu (no scrolling). */
export function ChakraColumns({ menu, onPick, className }: { menu?: boolean; onPick?: () => void; className?: string }) {
  if (menu) {
    const n = 4;
    const per = Math.ceil(CHAKRAS.length / n);
    return (
      <div className={cn("grid grid-cols-4 gap-x-3", className)}>
        {Array.from({ length: n }, (_, c) => (
          <ul key={c}>{CHAKRAS.slice(c * per, (c + 1) * per).map((a) => <li key={a.slug}><Cell item={a} menu onPick={onPick} /></li>)}</ul>
        ))}
      </div>
    );
  }
  const mid = Math.ceil(CHAKRAS.length / 2);
  const left = CHAKRAS.slice(0, mid);
  const right = CHAKRAS.slice(mid);
  return (
    <ul className={cn("max-h-[min(70vh,34rem)] overflow-y-auto pr-1", className)}>
      {left.map((a, i) => (
        <li key={a.slug} className="grid grid-cols-2 gap-x-8">
          <Cell item={a} menu={menu} onPick={onPick} />
          <Cell item={right[i]} menu={menu} onPick={onPick} />
        </li>
      ))}
    </ul>
  );
}
