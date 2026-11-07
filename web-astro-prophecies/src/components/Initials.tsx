import { cn } from "@/lib/utils";

/** Placeholder portrait: initials in a gold-ringed medallion (used when no freely licensed portrait is available). */
export function Initials({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("") || name[0];
  return (
    <span aria-hidden className={cn("relative flex shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,hsl(160_55%_26%),hsl(163_76%_11%))] font-display font-semibold text-gold-soft ring-2 ring-gold/70 ring-offset-2 ring-offset-cream", className)}>
      {initials}
    </span>
  );
}
