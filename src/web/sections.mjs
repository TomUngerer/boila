/**
 * The app's main sections, each its own Astro page (src/pages), as in LMAB.
 * Moving between sections is a page load; inside one, the router switches
 * screens in place. Addresses outside every section (the check-in flow,
 * visits, search pickers, sign-in, crawls) stay in whichever page is open,
 * so a flow keeps what was picked along the way.
 *
 * Read by the router (src/web/routing.ts), the dev server and the build
 * (astro.config.mjs writes dist/_redirects from it), so all three agree.
 */

/** @type {{ name: string; page: string; title: string; prefixes: string[] }[]} */
export const SECTIONS = [
  { name: "today", page: "/", title: "Boilà", prefixes: [] },
  { name: "explore", page: "/explore", title: "Explore · Boilà", prefixes: ["explore", "drinks", "locations", "users", "attributes"] },
  { name: "calendar", page: "/history", title: "Calendar · Boilà", prefixes: ["history"] },
  { name: "me", page: "/me", title: "Me · Boilà", prefixes: ["me", "stats", "notifications", "invite", "update-password", "groups"] },
  { name: "settings", page: "/settings", title: "Settings · Boilà", prefixes: ["settings"] },
];

/** The section an address belongs to, or null when it belongs to none. */
export function sectionOf(pathname) {
  const first = String(pathname).split("?")[0].split("/").filter(Boolean)[0];
  if (first === undefined) return "today";
  return SECTIONS.find((s) => s.prefixes.includes(first))?.name ?? null;
}

/** The page that serves an address: its section's, or the Today page for the rest. */
export function pageFor(pathname) {
  const name = sectionOf(pathname);
  return SECTIONS.find((s) => s.name === name)?.page ?? "/";
}

/**
 * Cloudflare Pages rewrites: every address to the page that serves it. Targets
 * are pretty addresses ("/explore", not "/explore.html", which Pages redirects
 * back). The catch-all wins over existing files, so each section page also
 * rewrites to itself.
 */
export function redirectsFile() {
  const lines = [];
  for (const s of SECTIONS) {
    if (s.page !== "/") lines.push(`${s.page} ${s.page} 200`);
    for (const p of s.prefixes) {
      if (`/${p}` !== s.page) lines.push(`/${p} ${s.page} 200`);
      lines.push(`/${p}/* ${s.page} 200`);
    }
  }
  lines.push("/* /index.html 200"); // as before: this form leaves real files (/_astro/…, the manifest) alone
  return lines.join("\n") + "\n";
}
