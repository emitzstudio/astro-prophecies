import path from "path";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { LOCKED_SOURCES } from "./src/config/locked";

const SRC = path.resolve(__dirname, "src");

/** Section firewall: closed sections' files can never be bundled or served, in dev or production. */
function sectionFirewall(): Plugin {
  const closed = (id: string) => {
    const file = path.resolve(id.split("?")[0]);
    if (!file.startsWith(SRC + path.sep)) return false;
    const rel = file.slice(SRC.length + 1).split(path.sep).join("/");
    return LOCKED_SOURCES.some((s) => (s.endsWith("/") ? rel.startsWith(s) : rel === s));
  };
  return {
    name: "section-firewall",
    enforce: "pre",
    load(id) {
      if (closed(id)) this.error(`Section firewall: "${path.relative(SRC, id.split("?")[0])}" belongs to a closed section and cannot be built or served. See src/config/locked.ts.`);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    // Raw file access to closed sections is refused as well.
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/locked-assets/**", ...LOCKED_SOURCES.map((s) => `**/src/${s.endsWith("/") ? s + "**" : s}`)] },
  },
  plugins: [sectionFirewall(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Expose both VITE_* (Vite default) and EXPO_PUBLIC_* (Rork's cross-platform
  // public-env convention, written by tools like getOrCreateAuthConfig).
  build: { sourcemap: true },
  envPrefix: ["VITE_", "EXPO_PUBLIC_"],
}));
