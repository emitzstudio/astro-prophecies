import { Link } from "react-router-dom";
import { Bookmark, Loader2, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { GoogleMark } from "@/components/chat/ChatParts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { signInOpen } from "@/config/access";

/** "Continue with Google" button for places that show account content. */
export function SignInButton({ compact, className, label = "Continue with Google" }: { reason?: string; compact?: boolean; className?: string; label?: string }) {
  const { signIn, isSigningIn, error } = useAuth();
  if (!signInOpen()) return null;
  return (
    <div className={className}>
      <button type="button" onClick={() => void signIn("google")} disabled={isSigningIn}
        className={cn("inline-flex items-center gap-2.5 rounded-full border border-plum/20 bg-white font-semibold text-plum shadow-sm transition hover:shadow-md active:scale-[.98] disabled:opacity-60", compact ? "px-3 py-1.5 text-[12.5px]" : "px-5 py-2.5")}>
        {isSigningIn ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <GoogleMark />}
        {label}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-magenta">{error}</p>}
    </div>
  );
}

function Avatar({ name, picture, size = 32 }: { name: string; picture?: string; size?: number }) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return picture
    ? <img src={picture} alt="" width={size} height={size} referrerPolicy="no-referrer" className="rounded-full ring-2 ring-gold/60" style={{ width: size, height: size }} />
    : <span className="grid place-items-center rounded-full bg-[#0B5A42] font-display font-semibold text-cream ring-2 ring-gold/60" style={{ width: size, height: size, fontSize: size * 0.45 }}>{initial}</span>;
}

/** Header account control: "Sign in" when signed out, avatar menu when signed in. */
export function AccountMenu({ full }: { full?: boolean }) {
  const { user, isLoading, isSigningIn, signIn, signOut } = useAuth();
  if (isLoading) return <span className={cn("inline-block animate-pulse rounded-full bg-plum/10", full ? "h-9 w-full" : "h-8 w-8")} aria-hidden />;
  if (!user) {
    if (!signInOpen()) return null;
    return (
      <button type="button" onClick={() => void signIn("google")} disabled={isSigningIn}
        className={cn("inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-plum/20 bg-white text-sm font-semibold text-plum shadow-sm transition hover:shadow-md active:scale-[.98] disabled:opacity-60", full ? "w-full justify-center px-4 py-2" : "px-2.5 py-1.5 sm:px-3")}>
        {isSigningIn ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <GoogleMark />} Sign in
      </button>
    );
  }
  const name = user.name || user.email.split("@")[0] || "Member";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("flex items-center gap-2 rounded-full text-left text-plum outline-none transition hover:bg-plum/10 focus-visible:ring-2 focus-visible:ring-saffron", full ? "w-full px-2 py-1.5" : "p-1")} aria-label={`Account: ${name}`}>
        <Avatar name={name} picture={user.picture} size={full ? 30 : 30} />
        {full && <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 border-gold/40 bg-cream">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate font-display text-lg font-semibold text-plum">{name}</span>
          <span className="block truncate text-xs text-plum/65">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gold/30" />
        <DropdownMenuItem asChild><Link to="/account" className="cursor-pointer text-plum"><Bookmark className="mr-2 h-4 w-4" /> My charts</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut} className="cursor-pointer text-plum"><LogOut className="mr-2 h-4 w-4" /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
