#!/usr/bin/env node
/**
 * Smoke test: drives the running app in headless Chrome through the run-boila
 * driver (.claude/skills/run-boila/driver.mjs) and fails if any screen is
 * blank, shows the error boundary or a not-found page, or logs a browser error.
 *
 *   npm run smoke                       # against http://localhost:4341
 *   BOILA_URL=http://localhost:4341 npm run smoke
 *
 * Needs the local Convex backend and the dev server running, DEV_EMAIL_INBOX=1
 * on the backend (sign-up is confirmed through the dev inbox), and the driver's
 * dependency: npm install --prefix .claude/skills/run-boila
 *
 * Each run signs up a new user (smoke<timestamp>@boila.test) in the local
 * database, in a fresh browser profile, so runs don't depend on each other.
 * Screenshots: $TMPDIR/boila-smoke-<timestamp>/shots.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DRIVER = join(ROOT, ".claude/skills/run-boila/driver.mjs");
const BASE = (process.env.BOILA_URL || "http://localhost:4341").replace(/\/$/, "");
const STAMP = Date.now();
const OUT = join(tmpdir(), `boila-smoke-${STAMP}`);
const USER = `smoke${STAMP}`;
// A real bar from the Marseille import (seed:marseille), where the smoke user checks in.
const BAR = "Coquetel Club";
const PASSWORD = "Smoke-Test-1";

function fail(msg) {
  console.error(`smoke: ${msg}`);
  process.exit(2);
}

// ------------------------------------------------------------- preflight
if (!existsSync(join(ROOT, ".claude/skills/run-boila/node_modules/playwright-core"))) fail("driver not installed: npm install --prefix .claude/skills/run-boila");
try {
  const r = await fetch(BASE + "/");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
} catch (e) {
  fail(`the app isn't answering at ${BASE} (${e.message}). Start it: npx astro dev --background --port 4341`);
}
let inbox = "";
try {
  inbox = execFileSync("npx", ["convex", "env", "get", "DEV_EMAIL_INBOX"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
} catch (e) {
  fail(`can't reach the Convex backend (${String(e.stderr || e.message).trim().split("\n")[0]}). Start it: npx convex dev`);
}
if (inbox !== "1") fail("DEV_EMAIL_INBOX isn't 1 on this backend, so sign-up can't be confirmed (local backend only: npx convex env set DEV_EMAIL_INBOX 1)");

// ---------------------------------------------------------------- script
/** A screen: open it, make sure it rendered, screenshot it. */
const screen = (path, name, ...expects) => [`goto ${path}`, "check", ...expects.map((x) => `expect ${x}`), `ss ${name}`];
/** Fails the run (driver prints ERROR) when the JS throws. */
const assert = (js, message) => `eval (() => { if (!(${js})) throw new Error(${JSON.stringify(message)}); return "ok"; })()`;
const LOG_SWITCH = "[...document.querySelectorAll('.menu-row')].find((r) => r.textContent.includes('Remind me to log')).querySelector('.switch')";

/** Change what BAR serves, as the app does. Before "add", the hidden visit must have left no trace of its 1664. */
const menu = (call, args) => `eval (async () => {
  const { api, m, q } = await import("/src/shared/lib/convex.ts");
  const bar = (await q(api.places.locationList, {})).find((l) => l.name === ${JSON.stringify(BAR)}).id;
  const had = (await q(api.menus.drinksAt, { place: bar })).some((d) => d.id === 1);
  await m(api.menus.${call}, { place: bar, ${args} });
  if (had !== ${call === "setGone"}) throw new Error("What a bar serves: a hidden visit showed, or adding by hand didn't");
  return "ok";
})()`.replace(/\s*\n\s*/g, " ");

const steps = [
  "# signed out",
  ...screen("/sign-in", "sign-in", "Sign in"),
  ...screen("/sign-up", "sign-up", "Next"),
  ...screen("/forgot-password", "forgot-password"),

  "# sign up, confirm through the dev inbox, land signed in",
  `signup ${USER}@boila.test ${PASSWORD} ${USER}`,
  "verify",

  "# a new account starts with the welcome screens, once",
  ...screen("/", "welcome", "Check in and log your drinks"),
  assert(`location.pathname === "/welcome"`, "A new account didn't start with the welcome screens"),
  "click Next",
  "expect Your night, at a glance",
  "click Next",
  "expect Find your mates",
  "click Next",
  "click Let's go",
  "sleep 800",
  assert(`location.pathname === "/"`, "The welcome screens didn't end on Today"),
  ...screen("/", "today", "Ready to start?"),
  "# an empty calendar says how it works",
  ...screen("/calendar", "calendar-new", "Your nights out, day by day"),
  "goto /",

  "# log a drink: check in at a place (searched, not the nearby ones, which",
  "# depends on location), skip company, pick a drink and a size. Clicks stay in the",
  "# app: a goto to a page outside the flow would drop what was picked.",
  "click .today-checkin",
  "check",
  // Hidden from others before the bar is picked: picking it checks in at once, and Today says it's private.
  "click .step .check",
  "fill Search locations = Coquetel",
  assert(`document.querySelector(".step .check input").checked`, "Searching unticked \"Hide this visit\""),
  `click ${BAR}`,
  // A new account knows nobody yet: no step asking who's there.
  assert(`location.pathname === "/check-in/drink"`, "With no mates yet, checking in didn't go straight to the drink"),
  "click 1664",
  "click Pint",
  "click Submit",
  assert(`location.pathname === "/"`, "Logging the drink didn't return to Today"),
  // 500 ml at 5.5 %: 22 g of alcohol, 2.2 French units (10 g each).
  `expect ${BAR}`,
  "expect Private visit",
  "expect 1 drink here",
  "expect 2.2",
  "ss logged-today",
  "click .same-again",
  "expect 2 drinks here",
  "expect 4.4",
  "# a drink with no name, in one tap, its units a guess; taken back, they're exact again",
  "click .plain-drink",
  "expect 3 drinks here",
  "expect about",
  "click Undo",
  "expect 2 drinks here",
  "click Calendar",
  "check",
  `expect ${BAR}`,
  "expect 4.4 units",
  "ss logged-calendar",
  "# a visit's form opened with nothing picked beforehand keeps its drinks",
  "click .visit-edit",
  "sleep 600",
  "eval (() => { sessionStorage.clear(); location.reload(); return 1; })()",
  "sleep 2500",
  `expect ${BAR}`,
  "expect 1664",
  "goto /calendar",
  "sleep 800",

  "# the tabs",
  // Mid-session, Explore starts with what your bar serves. A hidden visit's drinks aren't added to that; one put on the list by hand is.
  menu("add", "drinks:[1]"),
  ...screen("/explore?tab=drinks", "explore-drinks", `Poured at ${BAR}`),
  menu("setGone", "drink:1,gone:true"),
  "click Places",
  "check",
  "sleep 1500",
  assert(`!!document.querySelector(".explore-map")`, "The places didn't open as a map"),
  "ss explore-map",
  "click button.map-chip--switch",
  "sleep 800",
  assert(`!document.querySelector(".explore-map")`, "The map didn't switch to the list"),
  "ss explore-locations",
  "click Mates",
  "check",
  "ss explore-users",
  // Nobody browses the members: only your mates are listed, anyone else comes up by name.
  assert(`!document.querySelector(".explore .item-main")`, "Explore lists people a new account doesn't know"),
  "fill Search people = er",
  "sleep 600",
  "click .explore .item-main",
  assert(`location.pathname.startsWith("/@")`, "A person didn't open at /@username"),
  "check",
  "sleep 1200",
  "ss person",
  ...screen("/calendar", "calendar", "Add a visit"),
  ...screen("/me", "me", `@${USER}`),
  "# no bottle caps yet: how to earn them",
  "click .cap-pile",
  "expect A place added or corrected",
  "ss caps",

  "# a drink, and its edit form (opens prefilled)",
  ...screen("/explore?tab=drinks", "explore-again"),
  "click 1664",
  "check",
  "expect Kronenbourg",
  "ss drink",
  "goto /drinks/1/edit",
  "check",
  "sleep 1000",
  assert(`document.querySelector("input")?.value === "1664"`, "Edit drink didn't prefill the name"),

  "# everything else a signed-in user can open",
  ...screen("/drinks/new", "drink-new", "Select type"),
  ...screen("/places/new", "place-new"),
  ...screen("/stats", "stats"),
  ...screen("/stats/drinks", "stats-drinks", "1664"),
  ...screen("/stats/places", "stats-places", BAR),
  ...screen("/settings/notifications", "settings-notifications", "Mates drinking near me", "Remind me to log"),
  // Each switch saves on its own, and is still so when the screen is opened again.
  `eval ${LOG_SWITCH}.click()`, "sleep 1500", "goto /settings/notifications", "check", "expect Remind me to log", "sleep 800",
  assert(`!${LOG_SWITCH}.checked`, "the log reminder didn't stay off"),
  assert("document.querySelectorAll('.menu .switch:checked').length === 1", "turning off the log reminder changed another switch"),
  ...screen("/stats/favourite-drinks", "stats-fav-drinks"),
  ...screen("/stats/favourite-places", "stats-fav-places"),
  ...screen("/stats/disliked-drinks", "stats-disliked-drinks"),
  ...screen("/stats/disliked-places", "stats-disliked-places"),
  ...screen("/settings", "settings"),
  ...screen("/settings/profile", "settings-profile"),
  ...screen("/settings/account", "settings-account"),
  ...screen("/settings/preferences", "settings-preferences", "Theme"),
  ...screen("/settings/privacy-policy", "privacy"),
  ...screen("/settings/terms-and-conditions", "terms"),
  ...screen("/settings/review", "settings-review", "Only admins can see this."),
  ...screen("/settings/stopped", "settings-stopped", "Only admins can see this."),
  ...screen("/settings/password", "settings-password"),
  ...screen("/notifications", "notifications"),
  ...screen("/invite", "invite"),
  ...screen("/groups", "groups"),
  ...screen("/groups/new", "group-new"),
  ...screen("/check-in/place", "check-in-place"),
  ...screen("/check-in/drink", "check-in-drink"),
  ...screen("/invite-out", "invite-out"),
  ...screen("/visits/new", "visit-new"),
  ...screen("/me/relationships", "relationships"),
  ...screen("/drinks/new-subtype", "subtype-new"),
  ...screen("/places/new-type", "place-type-new"),
  ...screen("/places/edit-hours", "place-hours"),
  ...screen("/search/people", "search-people"),
  ...screen("/search/drink-types", "search-drink-types"),
  ...screen("/search/menu?place=417", "search-menu"),

  "# desktop layout (labelled sidebar from 1100px)",
  "viewport 1280 800",
  ...screen("/", "desktop-today"),
  ...screen("/explore", "desktop-explore"),
  ...screen("/calendar", "desktop-calendar"),
  ...screen("/me", "desktop-me"),
  "viewport 390 844",

  "# sign out",
  "signout",
  "check",
  "expect Sign in",

  "noerrors",
];

// ------------------------------------------------------------------- run
console.log(`smoke: ${BASE}, user ${USER}, screenshots in ${join(OUT, "shots")}`);
const driver = spawn(process.execPath, [DRIVER], { cwd: ROOT, env: { ...process.env, BOILA_URL: BASE, BOILA_OUT: OUT }, stdio: ["pipe", "pipe", "inherit"] });
driver.stdin.end(steps.join("\n") + "\n");

let out = "";
driver.stdout.setEncoding("utf8");
driver.stdout.on("data", (chunk) => {
  out += chunk;
  if (process.env.VERBOSE) process.stdout.write(chunk);
});
const code = await new Promise((resolve) => driver.on("close", resolve));

// The driver echoes "> cmd" then the result; a failed command's result starts with ERROR.
const lines = out.split("\n");
const failures = [];
let screens = 0;
for (let i = 0; i < lines.length; i++) {
  if (lines[i] === "> check" && lines[i + 1] && !lines[i + 1].startsWith("ERROR")) screens++;
  if (lines[i].startsWith("ERROR")) {
    const step = (lines[i - 1] ?? "").replace(/^> /, "");
    failures.push(`${step.length > 60 ? step.slice(0, 57) + "..." : step}: ${lines[i].slice(6)}`);
  }
}
// Delete the throwaway account (and what it logged) so runs don't pile up in "Suggested users".
// Kept when KEEP=1, to look around as it afterwards.
if (!process.env.KEEP) {
  try {
    execFileSync("npx", ["convex", "run", "seed:removeTestUsers", JSON.stringify({ only: USER })], { cwd: ROOT, stdio: "ignore" });
  } catch {
    console.error(`smoke: couldn't delete the test account ${USER} (npx convex run seed:removeTestUsers)`);
  }
}
if (failures.length || code !== 0) {
  console.error(`\nsmoke: FAILED (${failures.length} of ${steps.filter((s) => !s.startsWith("#")).length} steps)`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  if (!failures.length) console.error(`  driver exited with code ${code}`);
  console.error(`\nFull log: VERBOSE=1 npm run smoke. Screenshots: ${join(OUT, "shots")}`);
  process.exit(1);
}
console.log(`smoke: ok, ${screens} screens rendered, no browser errors`);
