// Admin-only sections. Only this Google account can open them; everyone else sees them
// greyed out in menus and is sent home if they type the address.
export const ADMIN_EMAIL = "vshnoooo@gmail.com";

/** URL prefixes only the admin may open. */
export const ADMIN_ONLY_PREFIXES = ["/reports", "/consult", "/chat", "/admin"] as const;

export function isAdminOnly(path: string) {
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase() || "/";
  return ADMIN_ONLY_PREFIXES.some((b) => p === b || p.startsWith(b + "/"));
}

/** Premium (paid) feature, open to the admin account only for now. */
export const PREMIUM_NAME = "Combination Finder";
export function isPremiumPath(path: string) {
  return /[?&]tab=finder\b/.test(path);
}
export const PREMIUM_TIP = "Premium (paid) feature. Open to the administrator only for now.";

export function isAdminEmail(email?: string | null) {
  return !!email && email.trim().toLowerCase() === ADMIN_EMAIL;
}
