import {
  Flower2, Grid3x3, Sun, Leaf, Hash, Home, Layers, HelpCircle, Moon, Heart, Star, Sparkles,
  BookOpen, Users, Flame, Gem, Landmark, ShoppingBag, Building2, GraduationCap, BadgeCheck, Telescope, MonitorCog,
  Orbit, Compass, Sunrise, Hourglass, Car, Handshake, Dices, CircleDot, Spline, Smartphone, CalendarDays, PenLine, Hand, type LucideIcon,
} from "lucide-react";

function YinYang({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a5 5 0 0 1 0 10a5 5 0 0 0 0 10" />
      <circle cx="12" cy="7" r="1.2" fill="currentColor" />
      <circle cx="12" cy="17" r="1.2" />
    </svg>
  );
}

const MAP: Record<string, LucideIcon> = {
  flower: Flower2, grid: Grid3x3, sun: Sun, leaf: Leaf, hash: Hash, home: Home, cards: Layers,
  help: HelpCircle, moon: Moon, heart: Heart, star: Star, sparkles: Sparkles, book: BookOpen,
  users: Users, flame: Flame, gem: Gem, column: Landmark,
  bag: ShoppingBag, building: Building2, cap: GraduationCap, badge: BadgeCheck, telescope: Telescope, monitor: MonitorCog,
  orbit: Orbit, compass: Compass, sunrise: Sunrise, hourglass: Hourglass, car: Car, handshake: Handshake,
  dices: Dices, ring: CircleDot, spline: Spline, phone: Smartphone, calendar: CalendarDays, pen: PenLine, hand: Hand,
};

export function RealmIcon({ name, className }: { name: string; className?: string }) {
  if (name === "yin") return <YinYang className={className} />;
  const I = MAP[name] ?? Star;
  return <I className={className} strokeWidth={1.4} aria-hidden />;
}
