// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { fileURLToPath } from "node:url";

/**
 * Boilà is one client-only React app (src/web) inside one Astro page, talking
 * to Convex. The data hooks shared with the Android app live in src/shared and
 * are imported as "@/…".
 */
const alias = [{ find: /^@\//, replacement: fileURLToPath(new URL("./src/shared/", import.meta.url)) }];

/** In dev, every app address serves the one page (the host does this with _redirects). */
/** @returns {import("vite").Plugin} */
function spaFallback() {
  return {
    name: "boila-spa-fallback",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? "/";
        const path = url.split("?")[0];
        const html = (req.headers.accept ?? "").includes("text/html");
        if (req.method === "GET" && html && path !== "/" && !path.startsWith("/@") && !path.startsWith("/_") && !/\.[a-z0-9]+$/i.test(path)) {
          req.url = "/" + (url.includes("?") ? url.slice(url.indexOf("?")) : "");
        }
        next();
      });
    },
  };
}

export default defineConfig({
  integrations: [react()],
  server: { port: 4340 },
  // The toolbar sits over the app's tab bar.
  devToolbar: { enabled: false },
  vite: {
    plugins: [spaFallback()],
    resolve: { alias },
  },
});
