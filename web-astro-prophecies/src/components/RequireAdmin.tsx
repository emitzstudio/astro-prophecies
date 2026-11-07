import { useEffect, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isAdminEmail } from "@/config/access";

/** Route guard: renders its children only for the admin account; anyone else is sent to the home page with a 401-style notice. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const ok = isAdminEmail(user?.email);
  useEffect(() => {
    if (!isLoading && !ok) toast.error("401 · Not authorised", { description: "This section is open to the administrator only.", id: "admin-only" });
  }, [isLoading, ok]);
  if (isLoading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-plum" aria-label="Loading" /></div>;
  if (!ok) return <Navigate to="/" replace state={{ unauthorised: true }} />;
  return <>{children}</>;
}

/** True when the signed-in account is the administrator. */
export function useIsAdmin() {
  const { user } = useAuth();
  return isAdminEmail(user?.email);
}
