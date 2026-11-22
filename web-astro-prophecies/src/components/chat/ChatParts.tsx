import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Coins, Loader2, Lock, UserRound } from "lucide-react";
import { signInOpen } from "@/config/access";
import { useAuth } from "@/hooks/useAuth";

export function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function SignInCard({ reason, title = "Sign in to continue", note }: { reason: string; title?: string; note?: ReactNode }) {
  const { signIn, isSigningIn, error, clearError } = useAuth();
  if (!signInOpen()) return (
    <div className="card-cream p-5 text-center" role="status">
      <Lock className="mx-auto h-8 w-8 text-gold" aria-hidden />
      <h2 className="mt-2 font-display text-2xl font-semibold text-plum">Paused for now</h2>
      <p className="mx-auto mt-1 max-w-xs text-sm text-plum/75">This feature needs an account and is not open to the public at the moment. All the free studios and tools remain open.</p>
    </div>
  );
  return (
    <div className="card-cream p-5 text-center">
      <Lock className="mx-auto h-8 w-8 text-gold" aria-hidden />
      <h2 className="mt-2 font-display text-2xl font-semibold text-plum">{title}</h2>
      <p className="mx-auto mt-1 max-w-xs text-sm text-plum/75">{reason}</p>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-magenta/10 px-3 py-2 text-sm text-magenta">
          {error} <button className="ml-1 underline" onClick={clearError}>Dismiss</button>
        </p>
      )}
      <button type="button" onClick={() => void signIn("google")} disabled={isSigningIn} className="mx-auto mt-4 flex items-center gap-3 rounded-full border border-plum/20 bg-white px-5 py-2.5 font-semibold text-plum shadow-sm transition hover:shadow-md disabled:opacity-60">
        {isSigningIn ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <GoogleMark />}
        Continue with Google
      </button>
      <p className="mt-3 text-xs text-plum/60">
        {note ? <>{note} </> : <>We keep a one-way hash of your Google account and IP address to share the free allowance fairly. </>}See our <Link to="/legal/privacy" target="_blank" className="underline">Privacy</Link> notice.
      </p>
    </div>
  );
}

function Option({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action: ReactNode }) {
  return (
    <div className="flex flex-col rounded-xl border border-gold/40 bg-white/70 p-3 text-left">
      <span className="flex items-center gap-2 font-display text-lg font-semibold text-plum">{icon}{title}</span>
      <span className="mt-0.5 flex-1 text-xs text-plum/70">{body}</span>
      <span className="mt-2">{action}</span>
    </div>
  );
}

/** Shown once the free allowance is used: credits, a plan, or a human astrologer. */
export function CreditsNeeded({ title, body }: { title: string; body: string }) {
  const soon = <span className="inline-flex rounded-full bg-gold/25 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-plum">Opening soon</span>;
  return (
    <div className="card-cream border-saffron/40 p-5 text-center">
      <Coins className="mx-auto h-8 w-8 text-saffron" aria-hidden />
      <h3 className="mt-2 font-display text-2xl font-semibold text-plum">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-plum/75">{body}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <Option icon={<Coins className="h-4 w-4 text-saffron" aria-hidden />} title="Credit pack" body="Pay as you go: credits for more AI questions, used only when you ask." action={soon} />
        <Option icon={<CalendarCheck className="h-4 w-4 text-teal" aria-hidden />} title="Monthly plan" body="A larger daily allowance of AI questions for regular readers." action={soon} />
        <Option icon={<UserRound className="h-4 w-4 text-plum" aria-hidden />} title="Human astrologer" body="Take your question to a verified astrologer." action={<Link to="/consult" className="text-sm font-semibold text-saffron-deep underline-offset-2 hover:underline">See consultations</Link>} />
      </div>
      <p className="mt-3 text-xs text-plum/60">Credits and plans aren't on sale yet. Nothing is charged today; your free questions renew every 24 hours.</p>
    </div>
  );
}

/** Renders **bold** in AI replies; everything else stays plain text. */
export function RichText({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part))}</>;
}
