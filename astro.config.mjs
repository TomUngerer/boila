// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { listPages, pageFor, patternOf, redirectsFile } from "./src/web/pages.mjs";

/**
 * Boilà is a client-only React app (src/web) with one Astro page per screen (src/pages), talking
 * to Convex. The data hooks shared with the Android app live in src/shared and
 * are imported as "@/…".
 */
const alias = [{ find: /^@\//, replacement: fileURLToPath(new URL("./src/shared/", import.meta.url)) }];

/** In dev, "/drinks/12" serves the page built for all drinks (the host does this with _redirects). */
/** @returns {import("vite").Plugin} */
function varyingPages() {
  return {
    name: "boila-varying-pages",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? "/";
        const path = url.split("?")[0];
        const html = (req.headers.accept ?? "").includes("text/html");
        const page = req.method === "GET" && html ? pageFor(path) : null;
        if (page && page !== path) req.url = page + (url.includes("?") ? url.slice(url.indexOf("?")) : "");
        next();
      });
    },
  };
}

/** The build writes dist/_redirects from the same list, so the host and the dev server agree. */
/** @type {import("astro").AstroIntegration} */
const pageRedirects = {
  name: "boila-page-redirects",
  hooks: {
    "astro:build:done": ({ dir }) => writeFileSync(new URL("_redirects", dir), redirectsFile()),
  },
};

/**
 * Fills in the service worker (public/sw.js) after the build: the pages, the files to keep on the phone, and a cache
 * name made from everything built. Same files, same name; anything changed, a new name and phones refetch.
 */
/** @type {import("astro").AstroIntegration} */
const serviceWorker = {
  name: "boila-service-worker",
  hooks: {
    "astro:build:done": ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const files = readdirSync(root, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => "/" + join(e.parentPath, e.name).slice(root.length).replaceAll("\\", "/").replace(/^\/+/, ""))
        .filter((f) => f !== "/sw.js")
        .sort();
      const small = (/** @type {string} */ f) => statSync(join(root, f)).size < 40_000;
      const keep = files.filter((f) => /^\/_astro\/.+\.(js|css|woff2)$/.test(f) || /^\/fonts\/.+\.ttf$/.test(f) || f === "/manifest.webmanifest" || (/\.(svg|png)$/.test(f) && small(f)));
      const sw = join(root, "sw.js");
      const src = readFileSync(sw, "utf8");
      const hash = createHash("sha256").update(src);
      for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
      const build = hash.digest("hex").slice(0, 12);
      /** @type {Record<string, string>} */
      const fill = { __BUILD__: build, __PAGES__: JSON.stringify(listPages().map(({ route, page }) => [patternOf(route), page])), __FILES__: JSON.stringify(keep) };
      let out = src;
      for (const [name, value] of Object.entries(fill)) {
        if (!out.includes(name)) throw new Error(`sw.js has no ${name} placeholder.`);
        out = out.replaceAll(name, () => value);
      }
      writeFileSync(sw, out);
      logger.info(`service worker: boila-${build}, ${keep.length} files kept`);
    },
  },
};

export default defineConfig({
  integrations: [react(), pageRedirects, serviceWorker],
  // explore.astro → dist/explore.html, served at /explore.
  build: { format: "file" },
  server: { port: 4340 },
  // The toolbar sits over the app's tab bar.
  devToolbar: { enabled: false },
  vite: {
    plugins: [varyingPages()],
    resolve: { alias },
  },
});
