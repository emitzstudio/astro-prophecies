import { Link } from "react-router-dom";
import { Crown, Telescope } from "lucide-react";
import { SignInButton } from "@/components/account/AccountParts";
import { useAuth } from "@/hooks/useAuth";

/** Shown instead of the Combination Finder for everyone except the administrator. */
export function PremiumGate() {
  const { user } = useAuth();
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="card-cream max-w-lg p-8 text-center" role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#0B5A42] text-cream"><Telescope className="h-6 w-6" aria-hidden /></span>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F26B1D] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"><Crown className="h-3.5 w-3.5" aria-hidden />Premium · Paid</p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-plum">Combination Finder</h2>
        <p className="mt-2 text-plum/80">Find the exact dates and times when a combination of placements holds. This is a paid premium feature and it is not open to the public yet.</p>
        {!user && <div className="mt-5 flex justify-center"><SignInButton /></div>}
        {user && <p className="mt-4 text-sm text-plum/65">Signed in as {user.email}. This account does not have access yet.</p>}
        <Link to="/software/astrology" className="mt-5 inline-block text-sm font-semibold text-plum underline-offset-4 hover:underline">Back to the free Kundli</Link>
      </div>
    </div>
  );
}
