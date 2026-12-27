// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pageFor, redirectsFile } from "./src/web/sections.mjs";

/**
 * Boilà is one client-only React app (src/web) inside one Astro page, talking
 * to Convex. The data hooks shared with the Android app live in src/shared and
 * are imported as "@/…".
 */
const alias = [{ find: /^@\//, replacement: fileURLToPath(new URL("./src/shared/", import.meta.url)) }];

/** In dev, every app address serves its section's page (the host does this with _redirects). */
/** @returns {import("vite").Plugin} */
function spaFallback() {
  return {
    name: "boila-spa-fallback",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? "/";
        const path = url.split("?")[0];
        const html = (req.headers.accept ?? "").includes("text/html");
        if (req.method === "GET" && html && path !== "/" && path !== pageFor(path) && !path.startsWith("/@") && !path.startsWith("/_") && !/\.[a-z0-9]+$/i.test(path)) {
          req.url = pageFor(path) + (url.includes("?") ? url.slice(url.indexOf("?")) : "");
        }
        next();
      });
    },
  };
}

/** The build writes dist/_redirects from the section map, so the host and the dev server agree. */
/** @type {import("astro").AstroIntegration} */
const sectionRedirects = {
  name: "boila-section-redirects",
  hooks: {
    "astro:build:done": ({ dir }) => writeFileSync(new URL("_redirects", dir), redirectsFile()),
  },
};

export default defineConfig({
  integrations: [react(), sectionRedirects],
  // explore.astro → dist/explore.html, served at /explore (the rewrites point there).
  build: { format: "file" },
  server: { port: 4340 },
  // The toolbar sits over the app's tab bar.
  devToolbar: { enabled: false },
  vite: {
    plugins: [spaFallback()],
    resolve: { alias },
  },
});
