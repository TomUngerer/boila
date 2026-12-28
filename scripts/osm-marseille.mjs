#!/usr/bin/env node
/**
 * Real bars, pubs and wine shops (cavistes) in Marseille from OpenStreetMap →
 * convex/data/marseille-bars.json,
 * which `npx convex run seed:marseille` loads (adds new places, updates known ones).
 *
 *   node scripts/osm-marseille.mjs            # fetch from the Overpass API
 *   node scripts/osm-marseille.mjs raw.json   # or convert a saved Overpass response
 *
 * Data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright):
 * the app credits it on its maps.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "convex/data/marseille-bars.json");
const QUERY = `[out:json][timeout:90];
area["boundary"="administrative"]["admin_level"="8"]["name"="Marseille"]->.m;
(nwr["amenity"~"^(bar|pub)$"]["name"](area.m);nwr["shop"="wine"]["name"](area.m););
out center tags;`;

async function load() {
  const file = process.argv[2];
  if (file) return JSON.parse(fs.readFileSync(file, "utf8"));
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "boila-seed/0.1" },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!res.ok) throw new Error(`Overpass answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]; // index + 1 = the app's day: 1 = Monday … 7 = Sunday

/** "Mo-Fr 17:00-01:00; Sa,Su 15:00-02:00" → rows. Anything fancier (PH, months, "off", sunset) → none. */
function hours(spec) {
  if (!spec || /PH|SH|sunset|sunrise|week|\[|"|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(spec)) return [];
  const rows = [];
  // Some mappers separate day rules with ", " instead of "; " ("Mo-Th 18:00-23:30, Fr-Su 18:00-02:30").
  const rules = spec.replace(/,\s+(?=(?:Mo|Tu|We|Th|Fr|Sa|Su)\b)/g, ";").split(";");
  for (const rule of rules.map((r) => r.trim()).filter(Boolean)) {
    if (rule === "24/7") return [{ days: [1, 2, 3, 4, 5, 6, 7], open: "00:00", close: "23:59" }];
    const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?)+)?\s*(.*)$/);
    if (!m) return [];
    const [, dayPart, timePart] = m;
    if (/^off$|^closed$/i.test(timePart)) continue;
    const days = new Set();
    for (const d of (dayPart ?? "Mo-Su").split(",").filter(Boolean)) {
      const [a, b] = d.split("-").map((x) => DAYS.indexOf(x));
      if (a < 0 || (b !== undefined && b < 0)) return [];
      if (b === undefined) days.add(a);
      else for (let i = a; ; i = (i + 1) % 7) { days.add(i); if (i === b) break; } // Fr-Mo wraps
    }
    for (const span of timePart.split(",").map((s) => s.trim())) {
      const t = span.match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})\+?$/);
      if (!t) return [];
      const hhmm = (h, mm) => `${String(Number(h) % 24).padStart(2, "0")}:${mm}`;
      rows.push({ days: [...days].map((d) => d + 1).sort((x, y) => x - y), open: hhmm(t[1], t[2]), close: hhmm(t[3], t[4]) });
    }
  }
  return rows;
}

/** OpenStreetMap doesn't say which pubs are Irish, so Marseille's are named here (checked on marseille-tourisme.com). */
const IRISH = /irish pub|^the shamrock$|^o'malley's$|^connolly's corner$|^little temple bar$/i;

/** Nor which bars are really concert halls (checked on marseille-tourisme.com). "Le Poste à Galène" is Le Makeda since 2019. */
const MUSIC = /^le molotov$|^le poste à galène$|^le makeda$|^l'intermédiaire$|^la maison hantée$/i;

function type(tags) {
  const name = tags.name;
  if (tags.shop === "wine") return "Wine shop"; // a caviste: "Cave" in French
  if (IRISH.test(name)) return "Irish pub";
  if (MUSIC.test(name)) return "Music venue";
  if (tags.amenity === "pub") return "Pub";
  if (tags.craft === "brewery" || tags.microbrewery === "yes") return "Brewery";
  if (tags.brewery || /bi[eè]res?\b|beer|brew|craft|houblon|mousse/i.test(name)) return "Craft beer bar";
  if (/\bcaves?\b|\bvins?\b|wine|vinothè|\bvino\b/i.test(name) || tags["drink:wine"] === "served") return "Wine bar";
  return "Bar";
}

function attrs(tags) {
  const out = [];
  const yes = (k) => tags[k] === "yes";
  if (yes("outdoor_seating")) out.push("Terrace");
  if (["wlan", "yes", "wifi"].includes(tags.internet_access) || yes("wifi")) out.push("Wi-Fi");
  if (yes("food") || tags.cuisine) out.push("Food");
  if (yes("live_music")) out.push("Live music");
  if (tags.sport || yes("television") || yes("tv")) out.push("Sports on TV");
  if (tags.dog === "yes") out.push("Dog friendly");
  if (yes("payment:credit_cards") || yes("payment:cards") || yes("payment:debit_cards")) out.push("Card payment");
  if (tags.wheelchair === "yes") out.push("Wheelchair access");
  if (["outside", "yes", "separated", "isolated"].includes(tags.smoking)) out.push("Smoking area");
  return out;
}

const instagram = (v) => {
  if (!v) return undefined;
  const handle = v.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/[/?].*$/, "");
  return handle || undefined;
};

const raw = await load();
const seen = new Set();
const bars = [];
for (const e of raw.elements ?? []) {
  const t = e.tags ?? {};
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  if (!t.name || lat == null || lng == null) continue;
  if (t.disused === "yes" || t["disused:amenity"] || t.opening_hours === "closed") continue;
  // The same bar mapped as a point and a building: keep one.
  const key = `${t.name.toLowerCase()}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const street = t["addr:street"];
  bars.push({
    osmId: `${e.type}/${e.id}`,
    name: t.name.trim(),
    address: street ? [t["addr:housenumber"], street].filter(Boolean).join(" ") : undefined,
    postcode: t["addr:postcode"],
    lat: Math.round(lat * 1e6) / 1e6,
    lng: Math.round(lng * 1e6) / 1e6,
    type: type(t),
    attrs: attrs(t),
    website: t.website ?? t["contact:website"],
    phone: t.phone ?? t["contact:phone"],
    instagram: instagram(t["contact:instagram"] ?? t.instagram),
    hours: hours(t.opening_hours),
  });
}
bars.sort((a, b) => a.name.localeCompare(b.name, "fr"));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ source: "© OpenStreetMap contributors, ODbL", fetched: new Date().toISOString().slice(0, 10), bars }, null, 1) + "\n");
const count = (f) => bars.filter(f).length;
console.log(`${bars.length} places → ${path.relative(ROOT, OUT)}`);
console.log(`  types: ${Object.entries(bars.reduce((m, b) => ((m[b.type] = (m[b.type] ?? 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(", ")}`);
console.log(`  with address ${count((b) => b.address)}, hours ${count((b) => b.hours.length)}, website ${count((b) => b.website)}, amenities ${count((b) => b.attrs.length)}`);
