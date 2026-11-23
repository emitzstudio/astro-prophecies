// SECTION FIREWALL — the one place that decides which sections are closed.
//
// A closed section is shown in menus as inactive text, every URL under it shows the
// "Being prepared" page, and (the strong part) its code and data are NOT shipped:
// vite.config.ts refuses to build or serve any file listed in LOCKED_SOURCES, so there
// is nothing in the browser to hack into. To reopen a section, remove it from both
// lists below and restore its routes in App.tsx. Shop product photos were moved out of
// public/ into locked-assets/shop so they are not served; move them back to public/shop.
//
// Keep this file free of imports: vite.config.ts reads it directly.

/** URL prefixes that are closed. */
export const LOCKED_PREFIXES = ["/puja-homam", "/pooja", "/astrologers", "/shop", "/store", "/business", "/library", "/university", "/learn"] as const;

/** Source files and folders (relative to src/) that must never reach the browser. */
export const LOCKED_SOURCES = [
  "pages/puja/",
  "components/puja/",
  "components/shop/",
  "pages/Shop.tsx",
  "pages/ShopTools.tsx",
  "pages/Business.tsx",
  "pages/Enroll.tsx",
  "data/shop.ts",
  "data/puja.ts",
  "data/contact.ts",
  "lib/puja.ts",
  "lib/cart.ts",
] as const;

/** True when a link or URL points into a closed section. */
export function isLocked(path: string) {
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase() || "/";
  return LOCKED_PREFIXES.some((b) => p === b || p.startsWith(b + "/"));
}
