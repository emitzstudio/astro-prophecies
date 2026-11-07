import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth, RETURN_PATH_KEY } from "@/hooks/useAuth";

const CUSTOM_HOST = "astroprophecies.com";

export default function AuthCallback() {
  const { exchangeCode } = useAuth();
  const navigate = useNavigate();
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const code = new URLSearchParams(window.location.search).get("code");
    // Rork's sign-in always returns to the rork.app address. If the login was started on the
    // custom domain, this origin holds no PKCE verifier, so hand the code back to that domain
    // (which does) and let it finish the sign-in there.
    if (code && !localStorage.getItem("rork:pkce_verifier") && window.location.hostname !== CUSTOM_HOST) {
      window.location.replace(`https://${CUSTOM_HOST}/auth/callback${window.location.search}`);
      return;
    }
    const back = localStorage.getItem(RETURN_PATH_KEY) || "/";
    localStorage.removeItem(RETURN_PATH_KEY);
    if (!code) return navigate(back, { replace: true });
    void exchangeCode(code).finally(() => navigate(back, { replace: true }));
  }, [exchangeCode, navigate]);
  return (
    <div className="flex min-h-screen items-center justify-center gap-2 bg-cream text-plum">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Signing you in…
    </div>
  );
}
