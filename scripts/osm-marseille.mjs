#!/usr/bin/env node
/**
 * Real bars, pubs and wine shops (cavistes) in Marseille from OpenStreetMap →
 * convex/data/marseille-bars.json,
 * which `npx convex run seed:fillPlaces` loads (adds new places, and only fills what's empty in known ones).
 *
 *   node scripts/osm-marseille.mjs            # fetch from the Overpass API
 *   node scripts/osm-marseille.mjs raw.json   # or convert a saved Overpass response
 *
 * Addresses OpenStreetMap doesn't have come from the State's address base and its business register (see address()).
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
(nwr["amenity"~"^(bar|pub|nightclub|music_venue|cafe)$"]["name"](area.m);
nwr["shop"~"^(wine|alcohol|beverages)$"]["name"](area.m);
nwr["craft"~"^(brewery|winery)$"]["name"](area.m););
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
  // Public holidays, and one-off dates in a given year, have no place in the app: the ordinary week still counts.
  spec = spec?.split(";").filter((r) => !/^\s*(PH|SH|20\d\d)\b/.test(r)).join(";");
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

/** A café where you'd have a drink: a "bar" by name, or one of these. The rest are coffee shops, tea rooms and bakeries. */
const CAFE_BAR = /\bbar\b|\bpmu\b|^brasserie|^le petit nice$|^la samaritaine$|^la beer'ocratie$|^le chaperon rouge$|^la salle des machines$|^café de la banque$|^l'écomotive$|^café borély$/i;
const NOT_BAR = /snack|cr[êe]pe|chiche|caf[ée]t|^bar tabac$|creme/i;
/** Names that say it all, against what the map calls them. */
const KNOWN = { "la beer'ocratie": "Craft beer bar", "le chaperon rouge": "Pub", "keg & can": "Brewery", "la camaraderie": "Brewery" };
/** Mapped as breweries, wrongly ("brasserie" also means a restaurant), or a swimming pool, or the same place twice. */
const SKIP = /^(le français|au bord de l'eau|comptoir longchamp|piscine des caves|brasserie de la plaine)$/i;
/** Websites that are gone, or that spammers have taken over (checked 29 December 2026). */
const DEAD = /lamerveilleuse\.org|vertigobarfood\.com|lamaisonhantee\.net|grandbardesgoudes\.com|manneken-pis-marseille\.fr|elachedecuba\.com|lebierepauljack\.com|u-percut\.fr|barakajeux\.com|club27fr|damdys\.fr|asile404\.org/i;
/** What the bars' own websites say and the map doesn't (read 29 December 2026). */
const all = [1, 2, 3, 4, 5, 6, 7];
const OWN = {
  "la samaritaine": { phone: "+33 4 91 90 31 41", hours: [{ days: all, open: "07:00", close: "02:00" }] },
  "la beer'ocratie": { phone: "+33 4 91 92 10 09", instagram: "labeerocratie", hours: [{ days: [2, 3, 4, 5, 6], open: "10:00", close: "02:00" }] },
  "le bistrot plage": { hours: [{ days: all, open: "10:00", close: "22:00" }] },
  "barjac": { hours: [{ days: all, open: "10:00", close: "02:00" }] },
  "the shamrock": { phone: "+33 4 91 33 11 01", instagram: "shamrockmarseille" },
  "le molotov": { instagram: "lemolotovmarseille" },
  "les berthom marseille": { phone: "+33 9 74 73 56 54", instagram: "les_berthom_marseille" },
  "la brasserie communale": { instagram: "brasseriecommunale" },
  "keg & can": { phone: "+33 9 53 40 24 42", instagram: "kegandcan" },
  // The shop as it is now: the map also has its old address, spelt "La Bière de la Plaine".
  "La bière de la Plaine": { phone: "+33 4 91 47 32 54", instagram: "bieredelaplaine", hours: [{ days: [3, 4, 5, 6], open: "15:00", close: "19:00" }] },
  "coquetel club": { phone: "+33 6 62 01 23 24", instagram: "coquetel_club_marseille" },
  "asabiya": { instagram: "asabiya_" },
  "le chaperon rouge": { phone: "+33 9 63 66 98 92", instagram: "lechaperonrougemarseille" },
  "la camaraderie": { instagram: "la.camaraderie13" },
  "black stone": { instagram: "blackstone.marseille" },
  "fada bike café": { instagram: "fadabikecafemarseille" },
  "l'affranchi": { instagram: "sallelaffranchi" },
  "cave conseil chartreux": { instagram: "cave.conseil" },
  "boissons soiffe": { instagram: "boissons.soiffe" },
  "la cabane des amis": { phone: "+33 7 88 10 70 51", instagram: "cabanedesamis" },
  "le chapiteau - la belle-de-mai": { instagram: "le_chapiteau_marseille" },
  "v and b": { phone: "+33 4 91 52 58 71", instagram: "vandb_marseillerepublique" },
  "la palmeraie - le bazar": { phone: "+33 6 58 52 15 15" },
};

/** Nor which bars are really concert halls (checked on marseille-tourisme.com). "Le Poste à Galène" is Le Makeda since 2019. */
const MUSIC = /^le molotov$|^le poste à galène$|^le makeda$|^l'intermédiaire$|^la maison hantée$/i;

function type(tags) {
  const name = tags.name;
  if (KNOWN[name.toLowerCase()]) return KNOWN[name.toLowerCase()];
  if (tags.amenity === "nightclub") return "Club";
  if (tags.amenity === "music_venue") return "Music venue";
  if (tags.amenity === "cafe") return /\bbar\b|\bpmu\b/i.test(name) ? "Bar" : "Café";
  if (["alcohol", "beverages"].includes(tags.shop) || tags.craft === "winery") return "Wine shop";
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
  if (["payment:cards", "payment:credit_cards", "payment:debit_cards"].some((k) => tags[k] === "no") && !yes("payment:cards") && !yes("payment:credit_cards") && !yes("payment:debit_cards")) out.push("Cash only");
  if (tags.wheelchair === "yes") out.push("Wheelchair access");
  if (["outside", "yes", "separated", "isolated"].includes(tags.smoking)) out.push("Smoking area");
  return out;
}

const instagram = (v) => {
  if (!v) return undefined;
  const handle = v.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/[/?].*$/, "");
  return handle || undefined;
};

// --------------------------------------------------------------- addresses
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Two spellings of one street: "RUE FELIX PYAT", "Rue Félix Pyat". The kind of street and the little words don't count. */
const core = (s) => plain(s).split(" ").slice(1).filter((w) => !["de", "du", "des", "la", "le", "les", "l", "d"].includes(w)).map((w) => ({ saint: "st", sainte: "ste", general: "gal", marechal: "mal" })[w] ?? w).join(" ");

/** The street and postcode at each point, from the State's address base (Base Adresse Nationale). */
async function reverse(points) {
  const form = new FormData();
  form.set("data", new Blob([["id,lat,lon", ...points.map((p) => `${p.osmId},${p.lat},${p.lng}`)].join("\n")]), "points.csv");
  form.set("index", "address");
  const res = await fetch("https://data.geopf.fr/geocodage/reverse/csv", { method: "POST", body: form });
  if (!res.ok) throw new Error(`The address base answered ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) ?? []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "")));
  return new Map(rows.map((r) => [r[0], Object.fromEntries(head.map((h, i) => [h, r[i]]))]));
}

/** Businesses by number (SIRET), from the public register: their address, and whether they've closed. */
async function register(sirets) {
  const out = new Map();
  const list = [...sirets];
  const start = Date.now();
  await Promise.all(list.map(async (s, i) => {
    await new Promise((r) => setTimeout(r, i * 170)); // it takes 7 requests a second
    const j = await fetch(`https://recherche-entreprises.api.gouv.fr/search?q=${s}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    for (const co of j?.results ?? []) for (const e of [...(co.matching_etablissements ?? []), co.siege]) if (e?.siret === s) out.set(s, e);
  }));
  console.log(`  register: ${out.size} of ${list.length} businesses (${Math.round((Date.now() - start) / 1000)} s)`);
  return out;
}

/** Every street of Marseille as the map spells it: the address base has lost its accents and capitals. */
async function streets() {
  const query = `[out:json][timeout:50];area["boundary"="administrative"]["admin_level"="8"]["name"="Marseille"]->.m;(way["highway"]["name"](area.m);nwr["place"="square"]["name"](area.m););out tags;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "boila-seed/0.1" }, body: new URLSearchParams({ data: query }) });
  if (!res.ok) throw new Error(`Overpass answered ${res.status}`);
  return new Map((await res.json()).elements.map((e) => [plain(e.tags.name), e.tags.name]));
}

/**
 * The address of a place the map has none for. Checked against the 96 it does have: the address base names the right
 * street 9 times in 10, but the right number only 3 in 4. So the number is given when the register, which knows the
 * business itself, names the same street; otherwise the street alone.
 */
function address(bar, near, business, names) {
  if (!near?.result_street || Number(near.result_distance) > 15) return {};
  const street = names.get(plain(near.result_street.replace(/ rn \d+$/i, ""))) ?? near.result_street.replace(/(^|[\s'-])(?!(?:de|du|des|la|le|les|et|d|l)\b)([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase());
  const reg = (business?.adresse ?? "").replace(/\s*13\d{3}\s.*$/, "").match(/^(\d+)\s*(BIS|TER)?\s+([A-Z].*)$/);
  const sure = reg && core(reg[3]) === core(near.result_street);
  return { address: sure ? `${reg[1]}${reg[2] ? ` ${reg[2].toLowerCase()}` : ""} ${street}` : street };
}

const raw = await load();
const seen = new Set();
const bars = [];
for (const e of raw.elements ?? []) {
  const t = e.tags ?? {};
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  if (!t.name || lat == null || lng == null) continue;
  if (SKIP.test(t.name) || (t.amenity === "cafe" && (!CAFE_BAR.test(t.name) || NOT_BAR.test(t.name)))) continue;
  if (t.disused === "yes" || t["disused:amenity"] || t.opening_hours === "closed") continue;
  // The same bar mapped as a point and a building: keep one.
  const key = `${t.name.toLowerCase()}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const street = t["addr:street"];
  const own = OWN[t.name] ?? OWN[t.name.toLowerCase()] ?? {};
  const site = t.website ?? t["contact:website"];
  const known = hours(t.opening_hours);
  bars.push({
    siret: t["ref:FR:SIRET"]?.replace(/\s/g, "").slice(0, 14),
    osmId: `${e.type}/${e.id}`,
    name: t.name.trim(),
    address: street ? [t["addr:housenumber"], street].filter(Boolean).join(" ") : undefined,
    postcode: t["addr:postcode"],
    lat: Math.round(lat * 1e6) / 1e6,
    lng: Math.round(lng * 1e6) / 1e6,
    type: type(t),
    attrs: attrs(t),
    website: site && !DEAD.test(site) ? site : undefined,
    phone: t.phone ?? t["contact:phone"] ?? own.phone,
    instagram: instagram(t["contact:instagram"] ?? t.instagram) ?? own.instagram,
    hours: known.length ? known : own.hours ?? [],
  });
}

// What the map still has wrong: a new name (its old contacts and hours go with the old one), or a place that's gone.
const fixes = JSON.parse(fs.readFileSync(path.join(ROOT, "convex/data/place-corrections.json"), "utf8"));
for (const b of [...bars]) {
  if (fixes.gone.some((g) => g.osmId === b.osmId)) { bars.splice(bars.indexOf(b), 1); continue; }
  const renamed = fixes.renamed.find((r) => r.osmId === b.osmId && r.was === b.name);
  if (renamed) Object.assign(b, { name: renamed.name, website: undefined, phone: undefined, instagram: undefined, hours: [] });
}

const before = new Set(fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")).bars.map((b) => b.osmId) : []);
const [near, businesses, names] = await Promise.all([reverse(bars), register(new Set(bars.map((b) => b.siret).filter((s) => s?.length === 14))), streets()]);
const closed = [];
for (const b of [...bars]) {
  const business = businesses.get(b.siret);
  const at = near.get(b.osmId);
  if (business?.etat_administratif === "F") {
    // Closed, or only sold: a place already in the app stays until someone's been to look. A new one isn't added.
    closed.push(`${b.name} (${business.date_fermeture})${before.has(b.osmId) ? "" : ", not added"}`);
    if (!before.has(b.osmId)) { bars.splice(bars.indexOf(b), 1); continue; }
  }
  if (!b.address) Object.assign(b, address(b, at, business, names));
  b.postcode ??= at?.result_postcode && Number(at.result_distance) <= 50 ? at.result_postcode : undefined;
  delete b.siret;
}
// The same place under two names or two kinds ("Bar Le Flint", "Le Flint"): the one already in the app wins, then the first.
const short = (s) => plain(s).replace(/\b(bar|pub|le|la|les|l|cafe|cave|caves|brasserie|tabac|du|de|des)\b/g, "").replace(/\s+/g, " ").trim();
const metres = (a, b) => Math.hypot((a.lat - b.lat) * 111320, (a.lng - b.lng) * 81000);
for (const b of [...bars]) {
  if (before.has(b.osmId)) continue;
  const twin = bars.find((o) => o !== b && short(o.name) && short(o.name) === short(b.name) && metres(o, b) < 80);
  if (twin) { console.log(`  same place: ${b.name} = ${twin.name}`); bars.splice(bars.indexOf(b), 1); }
}
bars.sort((a, b) => a.name.localeCompare(b.name, "fr"));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ source: "© OpenStreetMap contributors, ODbL. Addresses: Base Adresse Nationale and Recherche d'entreprises, Licence Ouverte", fetched: new Date().toISOString().slice(0, 10), bars }, null, 1) + "\n");
const count = (f) => bars.filter(f).length;
console.log(`Closed in the register (check before removing):\n  ${closed.join("\n  ")}`);
console.log(`${bars.length} places → ${path.relative(ROOT, OUT)}`);
console.log(`  types: ${Object.entries(bars.reduce((m, b) => ((m[b.type] = (m[b.type] ?? 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(", ")}`);
console.log(`  with address ${count((b) => b.address)}, hours ${count((b) => b.hours.length)}, website ${count((b) => b.website)}, amenities ${count((b) => b.attrs.length)}`);
