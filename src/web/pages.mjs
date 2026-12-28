/**
 * The app's addresses, read from src/pages: one Astro page per screen, as in LMAB. Used at build time and by the dev
 * server (astro.config.mjs), which hand the list on to dist/_redirects and the service worker.
 *
 * An address with a part that varies ("/drinks/12") is served by one built page, named after that part: "/drinks/id".
 */
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../pages/", import.meta.url));

/** @returns {{ route: string; page: string }[]} fixed addresses first: "/drinks/new" is not a drink */
export function listPages() {
  const files = /** @type {string[]} */ (readdirSync(dir, { recursive: true })).map((f) => f.replaceAll("\\", "/"));
  return files
    .filter((f) => f.endsWith(".astro") && f !== "404.astro")
    .map((f) => "/" + f.replace(/\.astro$/, "").replace(/(^|\/)index$/, ""))
    .map((route) => ({ route, page: route.replace(/\[(\w+)\]/g, "$1") }))
    // People are at "/@manon", built from src/pages/users/[username].
    .map((p) => ({ ...p, route: p.route.replace("/users/[username]", "/@[username]") }))
    .sort((a, b) => Number(a.route.includes("[")) - Number(b.route.includes("[")) || (a.route < b.route ? -1 : 1));
}

/** @param {string} route */
export const patternOf = (route) => `^${route.replace(/\[\w+\]/g, "[^/]+")}$`;

/** The built page that serves an address, or null when there is none. @param {string} pathname */
export function pageFor(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  return listPages().find((p) => new RegExp(patternOf(p.route)).test(path))?.page ?? null;
}

/**
 * Cloudflare Pages rewrites, for the addresses with a part that varies. A rewrite wins over a real file, so the fixed
 * addresses it would also match ("/drinks/new" for "/drinks/:id") come first, pointing at themselves.
 */
export function redirectsFile() {
  const pages = listPages();
  const varying = pages.filter((p) => p.route.includes("["));
  const fixed = pages.filter((p) => !p.route.includes("[") && varying.some((v) => new RegExp(patternOf(v.route)).test(p.route)));
  return [
    ...fixed.map((p) => `${p.route} ${p.page} 200`),
    ...varying.map((p) => `${p.route.replace(/\[(\w+)\]/g, ":$1")} ${p.page} 200`),
  ].join("\n") + "\n";
}
