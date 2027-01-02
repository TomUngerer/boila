/**
 * Data for an empty deployment: reference tables and a few drinks. Then load the
 * real places and the drinks catalogue. Safe to run twice (it stops if drink types
 * already exist).
 *
 *   npx convex run seed:all
 *   npx convex run seed:marseille    # bars, pubs and cavistes (OpenStreetMap)
 *   npx convex run seed:drinks       # the drinks catalogue
 */
import { go } from "./outings";
import { onMenu, serve, unserve } from "./lib/menu";
import { v } from "convex/values";
import { env, internalMutation, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { COUNTRIES } from "./lib/countries";
import { nextNum } from "./lib/ids";
import { expiresAfter } from "./visits";
import marseilleData from "./data/marseille-bars.json";
import corrections from "./data/place-corrections.json";
import details from "./data/place-details.json";
import boards from "./data/menu-boards.json";
import { notify } from "./lib/notify";
import { EDITOR_POINTS } from "./lib/caps";
import drinksData from "./data/drinks.json";

const FR: Record<string, string> = {
  Beer: "Bière", Wine: "Vin", Cider: "Cidre", Spirits: "Spiritueux", Cocktail: "Cocktail", Soft: "Sans alcool",
  Lager: "Blonde (lager)", "Pale ale": "Pale ale", IPA: "IPA", Stout: "Stout", Wheat: "Blanche", Sour: "Sour",
  Red: "Rouge", White: "Blanc", "Rosé": "Rosé", Sparkling: "Pétillant", Dry: "Brut", Sweet: "Doux",
  Pastis: "Pastis", Whisky: "Whisky", Gin: "Gin", Rum: "Rhum",
  Bar: "Bar", Pub: "Pub", "Irish pub": "Pub irlandais", "Music venue": "Salle de concert", "Craft beer bar": "Bar à bières", "Wine bar": "Bar à vin", Brewery: "Brasserie artisanale",
  Amber: "Ambrée", Brown: "Brune", Triple: "Triple", "Fruit beer": "Bière fruitée", Shandy: "Panachée", "Alcohol-free": "Sans alcool",
  Fortified: "Vin doux", Vodka: "Vodka", Tequila: "Tequila et mezcal", Brandy: "Eau-de-vie", Liqueur: "Liqueur", Aperitif: "Apéritif",
  "Long drink": "Long drink", "Short drink": "Short drink",
  Restaurant: "Restaurant", Club: "Boîte de nuit", Café: "Café", "Wine shop": "Cave",
};

const DRINK_TYPES: Record<string, string[]> = {
  Beer: ["Lager", "Pale ale", "IPA", "Stout", "Wheat", "Sour", "Amber", "Brown", "Triple", "Fruit beer", "Shandy", "Alcohol-free"],
  Wine: ["Red", "White", "Rosé", "Sparkling", "Fortified"],
  Cider: ["Dry", "Sweet"],
  Spirits: ["Pastis", "Whisky", "Gin", "Rum", "Vodka", "Tequila", "Brandy", "Liqueur", "Aperitif"],
  Cocktail: ["Long drink", "Short drink"],
};

const LOCATION_TYPES = ["Bar", "Pub", "Irish pub", "Craft beer bar", "Wine bar", "Brewery", "Restaurant", "Club", "Music venue", "Café", "Wine shop"];

/** Font Awesome 5 names, as the app's attribute icons. */
const ATTRIBUTES: { type: "location" | "drink"; name: string; icon: string; description: string }[] = [
  { type: "location", name: "Terrace", icon: "umbrella-beach", description: "Seats outside." },
  { type: "location", name: "Wi-Fi", icon: "wifi", description: "Free Wi-Fi for customers." },
  { type: "location", name: "Food", icon: "utensils", description: "Serves food." },
  { type: "location", name: "Live music", icon: "music", description: "Bands or DJs on some nights." },
  { type: "location", name: "Sports on TV", icon: "tv", description: "Shows the match." },
  { type: "location", name: "Dog friendly", icon: "dog", description: "Dogs welcome." },
  { type: "location", name: "Cash only", icon: "money-bill-wave", description: "Doesn't take cards." },
  { type: "location", name: "Wheelchair access", icon: "wheelchair", description: "Step-free entrance." },
  { type: "location", name: "Board games", icon: "dice", description: "Games to borrow." },
  { type: "location", name: "Smoking area", icon: "smoking", description: "Somewhere to smoke." },
  { type: "location", name: "Heated terrace", icon: "fire", description: "Heaters outside in winter." },
  { type: "location", name: "Air conditioning", icon: "snowflake", description: "Cool inside in summer." },
  { type: "location", name: "Power sockets", icon: "plug", description: "Somewhere to charge your phone." },
  { type: "location", name: "Toilet seats", icon: "toilet", description: "You can actually sit down." },
  { type: "location", name: "Accessible toilet", icon: "restroom", description: "Room for a wheelchair." },
  { type: "location", name: "Unisex toilets", icon: "venus-mars", description: "The same toilets for everyone." },
  { type: "location", name: "Karaoke", icon: "microphone", description: "Your turn to sing." },
  { type: "location", name: "Pub games", icon: "bullseye", description: "Pool, darts or table football." },
  { type: "location", name: "Late-night food", icon: "burger", description: "The kitchen's still open after 11 pm." },
  { type: "drink", name: "Rice beer", icon: "bowl-rice", description: "Brewed with rice as well as malt." },
  { type: "drink", name: "Organic", icon: "leaf", description: "Certified organic." },
  { type: "drink", name: "Gluten free", icon: "bread-slice", description: "Says gluten free on the label." },
  { type: "drink", name: "Unfiltered", icon: "filter-circle-xmark", description: "Left cloudy, not filtered clear." },
  { type: "drink", name: "Barrel aged", icon: "database", description: "Spent time in a wooden barrel." },
  { type: "drink", name: "Natural wine", icon: "seedling", description: "Made with next to nothing added." },
  { type: "drink", name: "Local", icon: "map-marker-alt", description: "Brewed or made in Provence." },
];

const DRINKS: { name: string; brewery?: string; country: string; subtype: string; abv: number }[] = [
  { name: "1664", brewery: "Kronenbourg", country: "France", subtype: "Lager", abv: 5.5 },
  { name: "Heineken", brewery: "Heineken", country: "Netherlands", subtype: "Lager", abv: 5 },
  { name: "Leffe Blonde", brewery: "Leffe", country: "Belgium", subtype: "Pale ale", abv: 6.6 },
  { name: "Hoegaarden", brewery: "Hoegaarden", country: "Belgium", subtype: "Wheat", abv: 4.9 },
  { name: "Guinness Draught", brewery: "Guinness", country: "Ireland", subtype: "Stout", abv: 4.2 },
];


export const all = internalMutation({
  args: {},
  handler: async (ctx) => {
    if ((await ctx.db.query("drinkTypes").first()) !== null) return "Already seeded.";

    const countries = new Map<string, Id<"countries">>();
    for (const [, name] of COUNTRIES) {
      countries.set(name, await ctx.db.insert("countries", { num: await nextNum(ctx, "countries"), name }));
    }

    const subtypes = new Map<string, { id: Id<"drinkSubtypes">; typeId: Id<"drinkTypes"> }>();
    for (const [type, subs] of Object.entries(DRINK_TYPES)) {
      const typeId = await ctx.db.insert("drinkTypes", { num: await nextNum(ctx, "drinkTypes"), name: type, nameFr: FR[type] });
      for (const s of subs) {
        const id = await ctx.db.insert("drinkSubtypes", { num: await nextNum(ctx, "drinkSubtypes"), typeId, name: s, nameFr: FR[s] });
        subtypes.set(s, { id, typeId });
      }
    }

    const locationTypes = new Map<string, Id<"locationTypes">>();
    for (const t of LOCATION_TYPES) {
      locationTypes.set(t, await ctx.db.insert("locationTypes", { num: await nextNum(ctx, "locationTypes"), name: t, nameFr: FR[t] }));
    }

    const attributes = new Map<string, Id<"attributes">>();
    for (const a of ATTRIBUTES) attributes.set(a.name, await ctx.db.insert("attributes", { num: await nextNum(ctx, "attributes"), ...a }));

    // The two special places every visit can use.
    await ctx.db.insert("locations", { num: await nextNum(ctx, "locations"), name: "Home / Shop", special: "home", attributeIds: [], favouriteCount: 0 });
    await ctx.db.insert("locations", { num: await nextNum(ctx, "locations"), name: "Away", special: "away", attributeIds: [], favouriteCount: 0 });

    for (const d of DRINKS) {
      const sub = subtypes.get(d.subtype)!;
      await ctx.db.insert("drinks", {
        num: await nextNum(ctx, "drinks"),
        name: d.name,
        brewery: d.brewery,
        countryId: countries.get(d.country),
        subtypeId: sub.id,
        typeId: sub.typeId,
        abv: d.abv,
        attributeIds: [],
        favouriteCount: 0,
      });
    }

    return "Seeded.";
  },
});

/** A place type, added to databases seeded before it existed. */
async function placeType(ctx: MutationCtx, name: "Irish pub" | "Music venue") {
  const old = (await ctx.db.query("locationTypes").take(100)).find((ty) => ty.name === name);
  return old?._id ?? await ctx.db.insert("locationTypes", { num: await nextNum(ctx, "locationTypes"), name, nameFr: FR[name] });
}

/** Gives the bars of one type in the data file that type, and touches nothing else about them (seed:marseille would rewrite every bar). */
async function retype(ctx: MutationCtx, name: "Irish pub" | "Music venue") {
  const typeId = await placeType(ctx, name);
  const done: string[] = [];
  for (const b of marseilleData.bars) {
    if (b.type !== name) continue;
    const place = await ctx.db.query("locations").withIndex("by_osm", (q) => q.eq("osmId", b.osmId)).unique();
    if (!place) continue;
    await ctx.db.patch("locations", place._id, { typeId });
    done.push(place.name);
  }
  return `${name}: ${done.join(", ") || "none found"}.`;
}

/** `npx convex run seed:irishPubs` */
export const irishPubs = internalMutation({ args: {}, handler: (ctx) => retype(ctx, "Irish pub") });
/** `npx convex run seed:musicVenues` */
export const musicVenues = internalMutation({ args: {}, handler: (ctx) => retype(ctx, "Music venue") });

/**
 * Real bars and pubs in Marseille (© OpenStreetMap contributors, ODbL), from
 * convex/data/marseille-bars.json (refresh it with `node scripts/osm-marseille.mjs`).
 * Adds new places and updates the ones it added before (matched on osmId); opening
 * hours are replaced. Run after seed:all, which creates the place types and amenities.
 *
 *   npx convex run seed:marseille
 */
export const marseille = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Older seeds called the cavistes' type "Shop": rename it in place.
    for (const ty of await ctx.db.query("locationTypes").take(100)) {
      if (ty.name === "Shop") await ctx.db.patch("locationTypes", ty._id, { name: "Wine shop", nameFr: "Cave" });
    }
    const types = new Map((await ctx.db.query("locationTypes").take(100)).map((t) => [t.name, t._id]));
    const amenities = new Map((await ctx.db.query("attributes").take(200)).filter((a) => a.type === "location").map((a) => [a.name, a._id]));
    if (!types.size) throw new Error("No place types yet: run seed:all first.");
    types.set("Irish pub", await placeType(ctx, "Irish pub"));
    types.set("Music venue", await placeType(ctx, "Music venue"));
    let added = 0, updated = 0, hours = 0;
    for (const b of marseilleData.bars) {
      const fields = {
        name: b.name,
        address: b.address,
        city: "Marseille",
        postcode: b.postcode,
        latitude: b.lat,
        longitude: b.lng,
        typeId: types.get(b.type) ?? types.get("Bar"),
        website: b.website,
        phone: b.phone,
        instagram: b.instagram,
        attributeIds: b.attrs.map((a) => amenities.get(a)).filter((id): id is Id<"attributes"> => id !== undefined),
        osmId: b.osmId,
      };
      const existing = await ctx.db.query("locations").withIndex("by_osm", (q) => q.eq("osmId", b.osmId)).unique();
      let locationId: Id<"locations">;
      if (existing) {
        await ctx.db.patch("locations", existing._id, fields);
        locationId = existing._id;
        updated++;
        for (const h of await ctx.db.query("openingHours").withIndex("by_location", (q) => q.eq("locationId", locationId)).take(50)) {
          await ctx.db.delete("openingHours", h._id);
        }
      } else {
        locationId = await ctx.db.insert("locations", { num: await nextNum(ctx, "locations"), favouriteCount: 0, ...fields });
        added++;
      }
      for (const h of b.hours) {
        await ctx.db.insert("openingHours", { num: await nextNum(ctx, "openingHours"), locationId, days: h.days, openTime: h.open, closeTime: h.close });
        hours++;
      }
    }
    return `Marseille: ${added} added, ${updated} updated, ${hours} opening-hour rows.`;
  },
});

/**
 * The drinks you'd order in Marseille. ABV is the usual figure (it can vary by vintage
 * or market). Adds missing drinks and updates known ones, matched on name.
 *
 *   npx convex run seed:drinks
 */
const CATALOGUE: { name: string; brewery?: string; country: string; subtype: string; abv: number }[] = [
  // Beer
  { name: "1664", brewery: "Kronenbourg", country: "France", subtype: "Lager", abv: 5.5 },
  { name: "1664 Blanc", brewery: "Kronenbourg", country: "France", subtype: "Wheat", abv: 5 },
  { name: "Kronenbourg", brewery: "Kronenbourg", country: "France", subtype: "Lager", abv: 4.2 },
  { name: "Pelforth Blonde", brewery: "Pelforth", country: "France", subtype: "Lager", abv: 5.8 },
  { name: "Heineken", brewery: "Heineken", country: "Netherlands", subtype: "Lager", abv: 5 },
  { name: "Desperados", brewery: "Heineken", country: "Netherlands", subtype: "Lager", abv: 5.9 },
  { name: "Carlsberg", brewery: "Carlsberg", country: "Denmark", subtype: "Lager", abv: 5 },
  { name: "Corona Extra", brewery: "Grupo Modelo", country: "Mexico", subtype: "Lager", abv: 4.5 },
  { name: "Leffe Blonde", brewery: "Leffe", country: "Belgium", subtype: "Pale ale", abv: 6.6 },
  { name: "Affligem Blonde", brewery: "Affligem", country: "Belgium", subtype: "Pale ale", abv: 6.7 },
  { name: "Grimbergen Blonde", brewery: "Grimbergen", country: "Belgium", subtype: "Pale ale", abv: 6.7 },
  { name: "La Chouffe", brewery: "Brasserie d'Achouffe", country: "Belgium", subtype: "Pale ale", abv: 8 },
  { name: "Duvel", brewery: "Duvel Moortgat", country: "Belgium", subtype: "Pale ale", abv: 8.5 },
  { name: "Hoegaarden", brewery: "Hoegaarden", country: "Belgium", subtype: "Wheat", abv: 4.9 },
  { name: "Paulaner Hefe-Weissbier", brewery: "Paulaner", country: "Germany", subtype: "Wheat", abv: 5.5 },
  { name: "Punk IPA", brewery: "BrewDog", country: "United Kingdom", subtype: "IPA", abv: 5.4 },
  { name: "Goose IPA", brewery: "Goose Island", country: "United States", subtype: "IPA", abv: 5.9 },
  { name: "Guinness Draught", brewery: "Guinness", country: "Ireland", subtype: "Stout", abv: 4.2 },
  { name: "Mort Subite Kriek", brewery: "Mort Subite", country: "Belgium", subtype: "Sour", abv: 4 },
  // Wine (by appellation)
  { name: "Côtes de Provence rosé", country: "France", subtype: "Rosé", abv: 13 },
  { name: "Bandol rosé", country: "France", subtype: "Rosé", abv: 13.5 },
  { name: "Bandol rouge", country: "France", subtype: "Red", abv: 14 },
  { name: "Cassis blanc", country: "France", subtype: "White", abv: 13 },
  { name: "Côtes du Rhône rouge", country: "France", subtype: "Red", abv: 13.5 },
  { name: "Bordeaux rouge", country: "France", subtype: "Red", abv: 13 },
  { name: "Picpoul de Pinet", country: "France", subtype: "White", abv: 12.5 },
  { name: "Sancerre blanc", country: "France", subtype: "White", abv: 12.5 },
  { name: "Champagne brut", country: "France", subtype: "Sparkling", abv: 12 },
  { name: "Crémant de Bourgogne", country: "France", subtype: "Sparkling", abv: 12 },
  { name: "Prosecco", country: "Italy", subtype: "Sparkling", abv: 11 },
  // Cider
  { name: "Loïc Raison Brut", brewery: "Loïc Raison", country: "France", subtype: "Dry", abv: 5.5 },
  // Pastis and spirits
  { name: "Ricard", brewery: "Pernod Ricard", country: "France", subtype: "Pastis", abv: 45 },
  { name: "Pastis 51", brewery: "Pernod Ricard", country: "France", subtype: "Pastis", abv: 45 },
  { name: "Pastis Henri Bardouin", brewery: "Distilleries et Domaines de Provence", country: "France", subtype: "Pastis", abv: 45 },
  { name: "Jameson", brewery: "Jameson", country: "Ireland", subtype: "Whisky", abv: 40 },
  { name: "Jack Daniel's Old No. 7", brewery: "Jack Daniel's", country: "United States", subtype: "Whisky", abv: 40 },
  { name: "Bombay Sapphire", brewery: "Bombay Spirits", country: "United Kingdom", subtype: "Gin", abv: 40 },
  { name: "Havana Club 3 Años", brewery: "Havana Club", country: "Cuba", subtype: "Rum", abv: 40 },
];

export const drinks = internalMutation({
  args: {},
  handler: async (ctx) => {
    const subtypes = new Map((await ctx.db.query("drinkSubtypes").take(200)).map((st) => [st.name, st]));
    const countries = new Map((await ctx.db.query("countries").take(400)).map((c) => [c.name, c._id]));
    if (!subtypes.size) throw new Error("No drink types yet: run seed:all first.");
    const existing = new Map((await ctx.db.query("drinks").take(5000)).map((d) => [d.name.toLowerCase(), d]));
    let added = 0, updated = 0;
    for (const d of CATALOGUE) {
      const sub = subtypes.get(d.subtype);
      if (!sub) throw new Error(`Unknown subtype ${d.subtype}`);
      const fields = { name: d.name, brewery: d.brewery, countryId: countries.get(d.country), subtypeId: sub._id, typeId: sub.typeId, abv: d.abv };
      const known = existing.get(d.name.toLowerCase());
      if (known) {
        await ctx.db.patch("drinks", known._id, fields);
        updated++;
      } else {
        await ctx.db.insert("drinks", { num: await nextNum(ctx, "drinks"), attributeIds: [], favouriteCount: 0, ...fields });
        added++;
      }
    }
    return `Drinks: ${added} added, ${updated} updated.`;
  },
});

/**
 * Adds the drinks of convex/data/drinks.json that aren't here yet, with the kinds they need, and marks the Provence and
 * organic ones. Safe on the live database: a drink already there only gains what it's missing, so corrections made in the
 * app stay. Can be run again.
 *
 *   npx convex run seed:fillDrinks
 */
export const fillDrinks = internalMutation({
  args: {},
  handler: async (ctx) => {
    const types = new Map((await ctx.db.query("drinkTypes").take(100)).map((ty) => [ty.name, ty._id]));
    if (!types.size) throw new Error("No drink types yet: run seed:all first.");
    const subtypes = new Map((await ctx.db.query("drinkSubtypes").take(300)).map((st) => [st.name, { _id: st._id, typeId: st.typeId }]));
    for (const [type, subs] of Object.entries(DRINK_TYPES)) {
      const typeId = types.get(type) ?? await ctx.db.insert("drinkTypes", { num: await nextNum(ctx, "drinkTypes"), name: type, nameFr: FR[type] });
      for (const s of subs) {
        if (!subtypes.has(s)) subtypes.set(s, { _id: await ctx.db.insert("drinkSubtypes", { num: await nextNum(ctx, "drinkSubtypes"), typeId, name: s, nameFr: FR[s] }), typeId });
      }
    }
    const countries = new Map((await ctx.db.query("countries").take(400)).map((c) => [c.name, c._id]));
    const traits = new Map((await ctx.db.query("attributes").take(200)).filter((a) => a.type === "drink").map((a) => [a.name, a._id]));
    const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const existing = new Map((await ctx.db.query("drinks").take(5000)).map((d) => [key(d.name), d]));
    let added = 0, filled = 0;
    const LOCAL = ["Côtes de Provence rosé", "Bandol rosé", "Bandol rouge", "Cassis blanc", "Pastis Henri Bardouin"].map((name) => ({ name, attrs: ["Local"] }));
    // Going by the ingredients on their labels.
    const RICE = ["Asahi Super Dry", "Chang", "Budweiser"].map((name) => ({ name, attrs: ["Rice beer"] }));
    const rows: { name: string; brewery?: string; country?: string; subtype?: string; abv?: number; attrs?: string[] }[] = [...drinksData.drinks, ...LOCAL, ...RICE];
    for (const d of rows) {
      const attributeIds = (d.attrs ?? []).map((a) => traits.get(a)).filter((id): id is Id<"attributes"> => id !== undefined);
      const sub = d.subtype ? subtypes.get(d.subtype) : undefined;
      const known = existing.get(key(d.name));
      if (known) {
        const patch = {
          ...(known.brewery ? {} : { brewery: d.brewery }),
          ...(known.countryId || !d.country ? {} : { countryId: countries.get(d.country) }),
          ...(known.subtypeId || !sub ? {} : { subtypeId: sub._id, typeId: sub.typeId }),
          ...(known.abv === undefined ? { abv: d.abv } : {}),
          ...(attributeIds.some((id) => !known.attributeIds.includes(id)) ? { attributeIds: [...new Set([...known.attributeIds, ...attributeIds])] } : {}),
        };
        if (Object.values(patch).some((x) => x !== undefined)) { await ctx.db.patch("drinks", known._id, patch); filled++; }
      } else if (sub) {
        await ctx.db.insert("drinks", { num: await nextNum(ctx, "drinks"), name: d.name, brewery: d.brewery, countryId: countries.get(d.country!), typeId: sub.typeId, subtypeId: sub._id, abv: d.abv, attributeIds, favouriteCount: 0 });
        added++;
      }
    }
    return `Drinks: ${added} added, ${filled} filled in.`;
  },
});

/** Websites that are gone, or that spammers have taken over (checked 29 December 2026). */
const DEAD_SITES = /lamerveilleuse\.org|vertigobarfood\.com|lamaisonhantee\.net|grandbardesgoudes\.com|manneken-pis-marseille\.fr|elachedecuba\.com|lebierepauljack\.com|u-percut\.fr|barakajeux\.com|club27fr|damdys\.fr|asile404\.org/i;

/** Adds the amenities and drink labels above that a database seeded earlier doesn't have yet. Can be run again: `npx convex run seed:labels` */
export const labels = internalMutation({
  args: {},
  handler: async (ctx) => {
    const has = new Map((await ctx.db.query("attributes").take(200)).map((a) => [a.name, a]));
    const missing = ATTRIBUTES.filter((a) => !has.has(a.name));
    // One whose explanation was reworded here gets the new words.
    const reworded: string[] = [];
    for (const { name, description } of ATTRIBUTES) {
      const old = has.get(name);
      if (!old || old.description === description) continue;
      await ctx.db.patch("attributes", old._id, { description });
      reworded.push(name);
    }
    for (const a of missing) await ctx.db.insert("attributes", { num: await nextNum(ctx, "attributes"), ...a });
    return `Added: ${missing.map((a) => a.name).join(", ") || "none, all there"}. Reworded: ${reworded.join(", ") || "none"}.`;
  },
});

/**
 * Most places take cards now, so it's the ones that don't that are worth saying: "Card payment" goes, also from the places
 * that had it, and "Cash only" is a new amenity, on none of them (renamed, it would have said the opposite). Can be run again.
 *
 *   npx convex run seed:cashOnly
 */
export const cashOnly = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("attributes").take(200);
    const cash = ATTRIBUTES.find((a) => a.name === "Cash only")!;
    if (!rows.some((a) => a.name === cash.name)) await ctx.db.insert("attributes", { num: await nextNum(ctx, "attributes"), ...cash });
    const card = rows.find((a) => a.name === "Card payment");
    if (!card) return "Cash only is there, Card payment was gone already.";
    let cleared = 0;
    for (const l of await ctx.db.query("locations").take(5000)) {
      if (!l.attributeIds.includes(card._id)) continue;
      await ctx.db.patch("locations", l._id, { attributeIds: l.attributeIds.filter((id) => id !== card._id) });
      cleared++;
    }
    await ctx.db.delete("attributes", card._id);
    return `Cash only added; Card payment removed, from ${cleared} places too.`;
  },
});

/**
 * Adds the places of convex/data/marseille-bars.json that aren't here yet, and fills what's empty in the others: address,
 * postcode, phone, website, Instagram, hours, amenities. Safe on the live database, unlike seed:marseille: what's already
 * there stays as it is, apart from websites that no longer belong to the bar. Can be run again.
 *
 *   npx convex run seed:fillPlaces
 */
export const fillPlaces = internalMutation({
  args: {},
  handler: async (ctx) => {
    const types = new Map((await ctx.db.query("locationTypes").take(100)).map((ty) => [ty.name, ty._id]));
    const amenities = new Map((await ctx.db.query("attributes").take(200)).filter((a) => a.type === "location").map((a) => [a.name, a._id]));
    if (!types.size) throw new Error("No place types yet: run seed:all first.");
    let added = 0, filled = 0, hours = 0, sites = 0;
    for (const b of marseilleData.bars) {
      const attributeIds = b.attrs.map((a) => amenities.get(a)).filter((id): id is Id<"attributes"> => id !== undefined);
      const has = await ctx.db.query("locations").withIndex("by_osm", (q) => q.eq("osmId", b.osmId)).unique();
      let locationId: Id<"locations">;
      let bare = true;
      if (has) {
        locationId = has._id;
        const dead = !!has.website && DEAD_SITES.test(has.website);
        const patch: { address?: string; postcode?: string; phone?: string; website?: string; instagram?: string; attributeIds?: Id<"attributes">[] } = {};
        for (const f of ["address", "postcode", "phone", "website", "instagram"] as const) if (!has[f] && b[f]) patch[f] = b[f];
        if (!has.attributeIds.length && attributeIds.length) patch.attributeIds = attributeIds;
        if (Object.keys(patch).length) filled++;
        if (dead) { patch.website = b.website; sites++; }
        if (dead || Object.keys(patch).length) await ctx.db.patch("locations", has._id, patch);
        bare = !(await ctx.db.query("openingHours").withIndex("by_location", (q) => q.eq("locationId", has._id)).first());
      } else {
        locationId = await ctx.db.insert("locations", {
          num: await nextNum(ctx, "locations"), name: b.name, address: b.address, city: "Marseille", postcode: b.postcode, latitude: b.lat, longitude: b.lng,
          typeId: types.get(b.type) ?? types.get("Bar"), website: b.website, phone: b.phone, instagram: b.instagram, attributeIds, favouriteCount: 0, osmId: b.osmId,
        });
        added++;
      }
      if (bare) for (const h of b.hours) {
        await ctx.db.insert("openingHours", { num: await nextNum(ctx, "openingHours"), locationId, days: h.days, openTime: h.open, closeTime: h.close });
        hours++;
      }
    }
    return `Places: ${added} added, ${filled} filled in, ${hours} opening-hour rows, ${sites} dead websites removed.`;
  },
});

/**
 * Fills what's still empty in the places of convex/data/place-details.json: address, phone, website, Instagram, hours, happy hours, and
 * their amenities. Safe on the live database: nothing already there changes, a place that has another name now is left alone,
 * and one that members have corrected gets no amenities. `check: true` only says what it would do. Can be run again.
 *
 *   npx convex run seed:fillDetails '{"check":true}'
 */
export const fillDetails = internalMutation({
  args: { check: v.optional(v.boolean()) },
  returns: v.array(v.string()),
  handler: async (ctx, { check }) => {
    const amenities = new Map((await ctx.db.query("attributes").take(200)).filter((a) => a.type === "location").map((a) => [a.name, a._id]));
    const said: string[] = [];
    const place = (osmId: string) => ctx.db.query("locations").withIndex("by_osm", (q) => q.eq("osmId", osmId)).unique();
    for (const d of details.deadSites) {
      const l = await place(d.osmId);
      if (!l || l.website !== d.website) continue;
      if (!check) await ctx.db.patch("locations", l._id, { website: undefined });
      said.push(`${d.name}: its website is gone, removed`);
    }
    for (const d of details.addresses) {
      const l = await place(d.osmId);
      if (l?.name !== d.name) { said.push(`${d.name}: left alone (${l ? `now ${l.name}` : "not here"})`); continue; }
      if (l.address || (l.postcode && l.postcode !== d.postcode)) continue;
      if (!check) await ctx.db.patch("locations", l._id, { address: d.address, postcode: d.postcode });
      said.push(`${d.name}: ${d.address}, ${d.postcode}`);
    }
    type Hour = { days: number[]; open: string; close: string };
    const places: { osmId: string; name: string; phone?: string; website?: string; instagram?: string; hours?: Hour[]; happy?: Hour[]; attrs?: string[] }[] = details.places;
    for (const d of places) {
      const l = await place(d.osmId);
      if (l?.name !== d.name) { said.push(`${d.name}: left alone (${l ? `now ${l.name}` : "not here"})`); continue; }
      const did: string[] = [];
      const patch: { phone?: string; website?: string; instagram?: string; attributeIds?: Id<"attributes">[] } = {};
      for (const f of ["phone", "website", "instagram"] as const) if (!l[f] && d[f]) { patch[f] = d[f]; did.push(f); }
      const corrected = await ctx.db.query("edits").withIndex("by_target", (q) => q.eq("kind", "place").eq("num", l.num)).first();
      const more = (d.attrs ?? []).filter((a) => { const id = amenities.get(a); return id && !l.attributeIds.includes(id); });
      if (more.length && !corrected) {
        patch.attributeIds = [...l.attributeIds, ...more.map((a) => amenities.get(a)!)];
        did.push(...more);
      }
      if (Object.keys(patch).length && !check) await ctx.db.patch("locations", l._id, patch);
      for (const [table, rows] of [["openingHours", d.hours], ["happyHours", d.happy]] as const) {
        if (!rows || await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", l._id)).first()) continue;
        did.push(table === "happyHours" ? "happy hour" : "hours");
        if (!check) for (const h of rows) await ctx.db.insert(table, { num: await nextNum(ctx, table), locationId: l._id, days: h.days, openTime: h.open, closeTime: h.close });
      }
      if (did.length) said.push(`${d.name}: ${did.join(", ")}`);
    }
    return check ? ["Nothing changed, only checked:", ...said] : said;
  },
});

/**
 * Adds what's on the menus of convex/data/menu-boards.json to what those places serve. Safe on the live database: what's
 * already listed stays as it is, and so does what someone has said is gone. Run seed:fillDrinks first, for the new drinks.
 * `check: true` only says what it would do. Can be run again.
 *
 *   npx convex run seed:fillBoards '{"check":true}'
 */
export const fillBoards = internalMutation({
  args: { check: v.optional(v.boolean()) },
  returns: v.array(v.string()),
  handler: async (ctx, { check }) => {
    const said: string[] = [];
    const drinkOf = new Map((await ctx.db.query("drinks").take(5000)).map((d) => [d.name, d._id]));
    for (const b of boards.places) {
      const found = (await ctx.db.query("locations").withSearchIndex("search_name", (q) => q.search("name", b.name)).take(20)).filter((l) => l.name === b.name && l.address === b.address);
      if (found.length !== 1) { said.push(`${b.name}: left alone (${found.length} with that name and address)`); continue; }
      for (const name of b.drinks) {
        const drinkId = drinkOf.get(name);
        if (!drinkId) { said.push(`${b.name}: no drink called ${name}`); continue; }
        if (await onMenu(ctx, found[0]._id, drinkId)) continue;
        if (!check) await ctx.db.insert("locationDrinks", { locationId: found[0]._id, drinkId, byHand: true, confirmedAt: Date.now() });
        said.push(`${b.name}: ${name}`);
      }
    }
    return check ? ["Nothing changed, only checked:", ...said] : said;
  },
});

/**
 * Applies convex/data/place-corrections.json: new names, and places that are gone. Safe on the live database: a place that
 * no longer has the old name is left alone, and so is a gone one that's in anyone's history, likes or suggestions (it says
 * which). `check: true` only says what it would do.
 *
 *   npx convex run seed:correctPlaces '{"check":true}'
 */
export const correctPlaces = internalMutation({
  args: { check: v.optional(v.boolean()) },
  returns: v.array(v.string()),
  handler: async (ctx, { check }) => {
    const said: string[] = [];
    const place = (osmId: string) => ctx.db.query("locations").withIndex("by_osm", (q) => q.eq("osmId", osmId)).unique();
    for (const r of corrections.renamed) {
      const l = await place(r.osmId);
      if (l?.name !== r.was) { said.push(`${r.was}: left alone (${l ? `now ${l.name}` : "not here"})`); continue; }
      if (!check) await ctx.db.patch("locations", l._id, { name: r.name, website: undefined, phone: undefined, instagram: undefined });
      said.push(`${r.was} → ${r.name}`);
    }
    for (const g of corrections.gone) {
      const l = await place(g.osmId);
      if (l?.name !== g.was) { said.push(`${g.was}: left alone (${l ? `now ${l.name}` : "not here"})`); continue; }
      const id = l._id;
      const used: string[] = [];
      for (const table of ["visits", "visitDrinks"] as const) {
        if (await ctx.db.query(table).withIndex("by_location_time", (q) => q.eq("locationId", id)).first()) used.push(table);
      }
      for (const table of ["beenLocations", "favouriteLocations", "dislikedLocations", "locationDrinks"] as const) {
        if (await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", id)).first()) used.push(table);
      }
      if (await ctx.db.query("edits").withIndex("by_target", (q) => q.eq("kind", "place").eq("num", l.num)).first()) used.push("edits");
      if ((await ctx.db.query("outings").take(2000)).some((o) => o.locationId === id)) used.push("outings");
      if ((await ctx.db.query("crawls").take(500)).some((c) => c.locationIds.includes(id))) used.push("crawls");
      if (used.length) { said.push(`${g.was}: left alone, in ${used.join(", ")}`); continue; }
      if (!check) {
        for (const table of ["openingHours", "happyHours"] as const) {
          for (const h of await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", id)).take(100)) await ctx.db.delete(table, h._id);
        }
        await ctx.db.delete("locations", id);
      }
      said.push(`${g.was}: removed`);
    }
    return check ? ["Nothing changed, only checked:", ...said] : said;
  },
});

/**
 * Deletes the made-up "Test …" places and drinks from older seeds, with everything that
 * points at them: visits there (and their drinks and company), drinks logged of them,
 * likes, dislikes, hours, "served here" rows and crawl stops. Local data only.
 *
 *   npx convex run seed:removeTestData
 */
export const removeTestData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const isTest = (name: string) => /^Test /.test(name);
    const places = (await ctx.db.query("locations").take(5000)).filter((l) => !l.special && isTest(l.name));
    const drinkRows = (await ctx.db.query("drinks").take(5000)).filter((d) => isTest(d.name));
    const placeIds = new Set<string>(places.map((l) => l._id));
    const drinkIds = new Set<string>(drinkRows.map((d) => d._id));
    const n = { places: places.length, drinks: drinkRows.length, visits: 0, drinksLogged: 0, other: 0 };

    const dropVisitDrink = async (vdId: Id<"visitDrinks">) => {
      for (const ld of await ctx.db.query("locationDrinks").withIndex("by_visit_drink", (q) => q.eq("visitDrinkId", vdId)).take(100)) {
        await ctx.db.delete("locationDrinks", ld._id); n.other++;
      }
      await ctx.db.delete("visitDrinks", vdId); n.drinksLogged++;
    };

    for (const l of places) {
      for (const visit of await ctx.db.query("visits").withIndex("by_location_time", (q) => q.eq("locationId", l._id)).take(5000)) {
        for (const vd of await ctx.db.query("visitDrinks").withIndex("by_visit", (q) => q.eq("visitId", visit._id)).take(500)) await dropVisitDrink(vd._id);
        for (const a of await ctx.db.query("visitAttendees").withIndex("by_visit", (q) => q.eq("visitId", visit._id)).take(500)) { await ctx.db.delete("visitAttendees", a._id); n.other++; }
        await ctx.db.delete("visits", visit._id); n.visits++;
      }
      for (const table of ["openingHours", "happyHours"] as const) {
        for (const h of await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", l._id)).take(500)) { await ctx.db.delete(table, h._id); n.other++; }
      }
      for (const f of await ctx.db.query("favouriteLocations").withIndex("by_location", (q) => q.eq("locationId", l._id)).take(5000)) { await ctx.db.delete("favouriteLocations", f._id); n.other++; }
      for (const ld of await ctx.db.query("locationDrinks").withIndex("by_location", (q) => q.eq("locationId", l._id)).take(5000)) { await ctx.db.delete("locationDrinks", ld._id); n.other++; }
    }
    for (const dl of (await ctx.db.query("dislikedLocations").take(10000)).filter((x) => placeIds.has(x.locationId))) { await ctx.db.delete("dislikedLocations", dl._id); n.other++; }

    for (const d of drinkRows) {
      for (const vd of await ctx.db.query("visitDrinks").withIndex("by_drink_time", (q) => q.eq("drinkId", d._id)).take(5000)) await dropVisitDrink(vd._id);
      for (const ld of await ctx.db.query("locationDrinks").withIndex("by_drink", (q) => q.eq("drinkId", d._id)).take(5000)) { await ctx.db.delete("locationDrinks", ld._id); n.other++; }
      for (const f of await ctx.db.query("favouriteDrinks").withIndex("by_drink", (q) => q.eq("drinkId", d._id)).take(5000)) { await ctx.db.delete("favouriteDrinks", f._id); n.other++; }
    }
    for (const dd of (await ctx.db.query("dislikedDrinks").take(10000)).filter((x) => drinkIds.has(x.drinkId))) { await ctx.db.delete("dislikedDrinks", dd._id); n.other++; }

    for (const c of await ctx.db.query("crawls").take(5000)) {
      const kept = c.locationIds.filter((id) => !placeIds.has(id));
      if (kept.length !== c.locationIds.length) { await ctx.db.patch("crawls", c._id, { locationIds: kept }); n.other++; }
    }
    for (const uc of await ctx.db.query("userCrawls").take(10000)) {
      const completedIds = uc.completedIds.filter((id) => !placeIds.has(id));
      const skippedIds = uc.skippedIds.filter((id) => !placeIds.has(id));
      if (completedIds.length !== uc.completedIds.length || skippedIds.length !== uc.skippedIds.length) { await ctx.db.patch("userCrawls", uc._id, { completedIds, skippedIds }); n.other++; }
    }

    for (const [kind, rows] of [["place", places], ["drink", drinkRows]] as const) {
      for (const r of rows) for (const e of await ctx.db.query("edits").withIndex("by_target", (q) => q.eq("kind", kind).eq("num", r.num)).take(500)) { await ctx.db.delete("edits", e._id); n.other++; }
    }
    for (const l of places) await ctx.db.delete("locations", l._id);
    for (const d of drinkRows) await ctx.db.delete("drinks", d._id);
    return `Removed ${n.places} places, ${n.drinks} drinks, ${n.visits} visits, ${n.drinksLogged} logged drinks, ${n.other} other rows.`;
  },
});

/**
 * Deletes the throwaway accounts the smoke test and the run-boila driver sign up
 * (usernames smoke<digits> and drv<digits>), with everything they logged, so they
 * stop filling "Suggested users". `only` deletes just that one username (the smoke
 * test passes its own at the end). Local backend only: the accounts' sign-in records
 * stay in the auth component, which has no delete; nobody signs in with them again.
 *   npx convex run seed:removeTestUsers
 *   npx convex run seed:removeTestUsers '{"fake":true}'    # the people from seed:fakeUsers
 */
export const removeTestUsers = internalMutation({
  args: { only: v.optional(v.string()), fake: v.optional(v.boolean()) },
  handler: async (ctx, { only, fake }) => {
    const isTest = (u?: string) => (fake ? FAKE_USERS.some((f) => f.username === u) : only ? u === only : /^(smoke|drv)\d+$/.test(u ?? ""));
    const people = (await ctx.db.query("users").take(5000)).filter((u) => isTest(u.username));
    const gone = new Set<string>(people.map((u) => u._id));
    const count: Record<string, number> = {};
    const del = async (table: any, id: any) => { await ctx.db.delete(table, id); count[table] = (count[table] ?? 0) + 1; };
    for (const u of people) {
      for (const table of ["favouriteDrinks", "dislikedDrinks", "favouriteLocations", "dislikedLocations", "beenLocations", "favouriteCrawls", "userCrawls", "friendGroups"] as const) {
        for (const row of await ctx.db.query(table).withIndex("by_user", (q: any) => q.eq("userId", u._id)).take(1000)) await del(table, row._id);
      }
      for (const row of await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", u._id)).take(1000)) await del("friends", row._id);
      for (const row of await ctx.db.query("friends").withIndex("by_friend", (q) => q.eq("friendId", u._id)).take(1000)) await del("friends", row._id);
      for (const row of await ctx.db.query("cheers").withIndex("by_user", (q) => q.eq("userId", u._id)).take(1000)) await del("cheers", row._id);
      for (const row of await ctx.db.query("cheers").withIndex("by_friend", (q) => q.eq("friendId", u._id)).take(1000)) await del("cheers", row._id);
      for (const row of await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", u._id)).take(1000)) await del("notifications", row._id);
      for (const row of await ctx.db.query("pushDevices").withIndex("by_user", (q) => q.eq("userId", u._id)).take(100)) await del("pushDevices", row._id);
      for (const row of await ctx.db.query("outings").withIndex("by_user", (q) => q.eq("userId", u._id)).take(1000)) await del("outings", row._id);
      for (const row of await ctx.db.query("outings").withIndex("by_host", (q) => q.eq("hostId", u._id)).take(1000)) await del("outings", row._id);
      for (const row of await ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", u._id)).take(1000)) await del("edits", row._id);
      for (const row of await ctx.db.query("wellbeing").withIndex("by_user_date", (q) => q.eq("userId", u._id)).take(1000)) await del("wellbeing", row._id);
      for (const row of await ctx.db.query("visitAttendees").withIndex("by_user", (q) => q.eq("userId", u._id)).take(1000)) await del("visitAttendees", row._id);
      for (const visit of await ctx.db.query("visits").withIndex("by_user_time", (q) => q.eq("userId", u._id)).take(1000)) {
        for (const row of await ctx.db.query("visitDrinks").withIndex("by_visit", (q) => q.eq("visitId", visit._id)).take(1000)) { await del("visitDrinks", row._id); await unserve(ctx, row.locationId, row.drinkId); }
        for (const row of await ctx.db.query("visitAttendees").withIndex("by_visit", (q) => q.eq("visitId", visit._id)).take(1000)) await del("visitAttendees", row._id);
        await del("visits", visit._id);
      }
      for (const crawl of await ctx.db.query("crawls").withIndex("by_creator", (q) => q.eq("creatorId", u._id)).take(1000)) await ctx.db.patch("crawls", crawl._id, { creatorId: undefined });
      for (const row of await ctx.db.query("users").withIndex("by_invited_by", (q) => q.eq("invitedBy", u._id)).take(1000)) await ctx.db.patch("users", row._id, { invitedBy: undefined });
      if (u.imageId) await ctx.storage.delete(u.imageId);
    }
    // Other people's rows that list them.
    if (gone.size) {
      const keep = (ids: string[]) => ids.filter((id) => !gone.has(id));
      for (const table of ["visits", "userCrawls"] as const) {
        for (const row of await ctx.db.query(table).take(10000)) {
          if (row.attendeeIds.some((id) => gone.has(id))) await ctx.db.patch(table, row._id, { attendeeIds: keep(row.attendeeIds) as any });
        }
      }
      for (const row of await ctx.db.query("friendGroups").take(10000)) {
        if (row.friendIds.some((id) => gone.has(id))) await ctx.db.patch("friendGroups", row._id, { friendIds: keep(row.friendIds) as any });
      }
    }
    for (const u of people) await ctx.db.delete("users", u._id);
    const rows = Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ");
    return `Removed ${people.length} test accounts${rows ? ` (${rows})` : ""}.`;
  },
});

const FAKE_USERS = [
  { username: "lea.mrs", firstName: "Léa", lastName: "Martin", dob: "1994-03-12", likes: ["Côtes de Provence rosé", "Cassis blanc", "Prosecco"], ml: 120 },
  { username: "karim13", firstName: "Karim", lastName: "Benali", dob: "1990-11-02", likes: ["1664", "Heineken", "Pelforth Blonde"], ml: 250 },
  { username: "jo_pastaga", firstName: "Joseph", lastName: "Rossi", dob: "1985-07-21", likes: ["Ricard", "Pastis 51", "Pastis Henri Bardouin"], ml: 20 },
  { username: "ines.hops", firstName: "Inès", lastName: "Garcia", dob: "1997-01-30", likes: ["Punk IPA", "La Chouffe", "Goose IPA"], ml: 500 },
  { username: "sam_stout", firstName: "Sam", lastName: "Walker", dob: "1992-09-08", likes: ["Guinness Draught", "Leffe Blonde", "Jameson"], ml: 500 },
  { username: "manon.blanche", firstName: "Manon", lastName: "Dubois", dob: "1996-05-17", likes: ["Hoegaarden", "1664 Blanc", "Paulaner Hefe-Weissbier"], ml: 250 },
  { username: "yanis_vp", firstName: "Yanis", lastName: "Haddad", dob: "1998-10-04", likes: ["Desperados", "Corona Extra"], ml: 330 },
  { username: "chloe.bulles", firstName: "Chloé", lastName: "Fabre", dob: "1993-12-21", likes: ["Champagne brut", "Prosecco", "Crémant de Bourgogne"], ml: 120 },
  { username: "nico_rhum", firstName: "Nicolas", lastName: "Perez", dob: "1988-02-09", likes: ["Havana Club 3 Años", "Jack Daniel's Old No. 7"], ml: 40 },
  { username: "fatou.d", firstName: "Fatou", lastName: "Diallo", dob: "1995-08-28", likes: ["Loïc Raison Brut", "Mort Subite Kriek"], ml: 330 },
  { username: "hugo_duvel", firstName: "Hugo", lastName: "Lefèvre", dob: "1991-04-15", likes: ["Duvel", "La Chouffe", "Affligem Blonde"], ml: 330 },
  { username: "camille.rouge", firstName: "Camille", lastName: "Roux", dob: "1987-09-30", likes: ["Bandol rouge", "Côtes du Rhône rouge", "Bordeaux rouge"], ml: 120 },
  { username: "theo.panier", firstName: "Théo", lastName: "Marchetti", dob: "1999-06-11", likes: ["Heineken", "Carlsberg", "1664"], ml: 500 },
  { username: "sofia_gt", firstName: "Sofia", lastName: "Nunes", dob: "1994-01-23", likes: ["Bombay Sapphire"], ml: 40 },
  { username: "max.joliette", firstName: "Maxime", lastName: "Olivier", dob: "1989-11-19", likes: ["Grimbergen Blonde", "Pelforth Blonde", "Goose IPA"], ml: 500 },
];

/**
 * Fifteen made-up people with a month of visits to bars around the Vieux-Port, for trying the app: a few are out right
 * now, the others were earlier today or last night. Dev backends only. `buddyOf` makes them buddies with that username,
 * both ways. No notifications are sent. Those already there are left alone; to bring them up to now, remove them (see
 * removeTestUsers) and run it again.
 *   npx convex run seed:fakeUsers '{"buddyOf":"…"}'
 */
export const fakeUsers = internalMutation({
  args: { buddyOf: v.optional(v.string()) },
  handler: async (ctx, { buddyOf }) => {
    if (env.DEV_EMAIL_INBOX !== "1") throw new Error("Made-up people are for dev backends only.");
    const byName = (username: string) => ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username)).first();
    const there = await Promise.all(FAKE_USERS.map((f) => byName(f.username)));
    if (there.every(Boolean)) return "They're all there already.";
    const buddy = buddyOf ? await byName(buddyOf) : null;
    if (buddyOf && !buddy) throw new Error(`No user @${buddyOf}.`);

    const far = (l: { latitude?: number; longitude?: number }) => Math.hypot(l.latitude! - 43.2951, (l.longitude! - 5.3743) * 0.73);
    const bars = (await ctx.db.query("locations").take(5000)).filter((l) => l.osmId && l.latitude !== undefined && l.longitude !== undefined).sort((a, b) => far(a) - far(b)).slice(0, 16);
    const drinkOf = new Map((await ctx.db.query("drinks").take(5000)).map((d) => [d.name, d]));
    if (!bars.length) throw new Error("No bars yet: run seed:marseille first.");

    const MIN = 60_000, HOUR = 60 * MIN, now = Date.now();
    const num = Math.max(0, ...(await ctx.db.query("users").take(5000)).map((u) => u.userNumber ?? 0));
    const ids: Id<"users">[] = [];
    const added = new Set<Id<"users">>();
    for (const [i, { likes: _l, ml: _m, ...who }] of FAKE_USERS.entries()) {
      const id = there[i]?._id ?? await ctx.db.insert("users", { ...who, language: "fr", city: "mrs", userNumber: num + added.size + 1 });
      if (!there[i]) added.add(id);
      ids.push(id);
    }
    // All buddies with each other; those already there have each other.
    for (const id of ids) {
      for (const other of ids) if (other !== id && (added.has(id) || added.has(other))) await ctx.db.insert("friends", { userId: id, friendId: other });
      if (buddy && added.has(id)) {
        await ctx.db.insert("friends", { userId: id, friendId: buddy._id });
        await ctx.db.insert("friends", { userId: buddy._id, friendId: id });
      }
    }

    let visits = 0, logged = 0;
    const out: string[] = [];
    const visit = async (i: number, bar: number, start: number, rounds: number, open: boolean, withWho?: number) => {
      if (!added.has(ids[i])) return;
      const { likes, ml } = FAKE_USERS[i];
      const place = bars[bar % bars.length];
      const attendeeIds = withWho === undefined ? [] : [ids[withWho]];
      const visitId = await ctx.db.insert("visits", { userId: ids[i], locationId: place._id, timestamp: start, expires: open ? expiresAfter(start) : Math.min(expiresAfter(start), start + 3 * HOUR), isPrivate: false, attendeeIds });
      for (const userId of attendeeIds) await ctx.db.insert("visitAttendees", { visitId, userId });
      visits++;
      if (open) out.push(`@${FAKE_USERS[i].username} at ${place.name}`);
      for (let n = 0; n < rounds; n++) {
        const drink = drinkOf.get(likes[(n + bar) % likes.length]);
        if (!drink) continue;
        await ctx.db.insert("visitDrinks", { visitId, userId: ids[i], locationId: place._id, drinkId: drink._id, ml: drink.name === "Jameson" ? 40 : ml, abv: drink.abv ?? 0, timestamp: Math.min(now, start + (5 + n * 40) * MIN) });
        logged++;
      }
    };
    const evening = (daysAgo: number, minutes: number) => { const d = new Date(now - daysAgo * 24 * HOUR); d.setUTCHours(17, minutes, 0, 0); return d.getTime(); };
    for (let i = 0; i < ids.length; i++) {
      // Two evenings a week for four weeks, each on their own days, now and then with someone.
      for (let n = 0; n < 8; n++) await visit(i, i * 3 + n * 2, evening(2 + i % 3 + Math.floor(n * 3.5), (i * 25 + n * 17) % 120), 1 + ((i + n) % 4), false, n % 3 === 0 ? (i + 1) % ids.length : undefined);
    }
    await visit(0, 0, now - 50 * MIN, 1, true);
    await visit(3, 1, now - 95 * MIN, 2, true, 4);
    await visit(1, 2, now - 5 * HOUR, 2, false);
    await visit(2, 3, now - 7 * HOUR, 1, false);
    await visit(4, 4, evening(1, 90), 3, false, 1);
    await visit(5, 5, now - 25 * MIN, 1, true);
    await visit(10, 6, now - 70 * MIN, 2, true, 12);
    for (const i of [6, 8, 11, 13]) await visit(i, i + 2, now - (3 + i / 2) * HOUR, 2, false);
    for (const i of [7, 9, 12, 14]) await visit(i, i + 1, evening(1, i * 8), 2, false);
    return `${added.size} people, ${visits} visits, ${logged} drinks${buddy ? `, buddies with @${buddy.username}` : ""}. Out now: ${out.join(", ") || "nobody"}.`;
  },
});

/**
 * Once, after menus.ts goes live: what's been logged so far fills what each place serves. Safe to run again.
 *   npx convex run seed:fillMenus
 */
export const fillMenus = internalMutation({
  args: {},
  returns: v.object({ logs: v.number(), removed: v.number(), served: v.number() }),
  handler: async (ctx) => {
    let removed = 0;
    for (const r of await ctx.db.query("locationDrinks").take(5000)) {
      const l = await ctx.db.get("locations", r.locationId);
      if (l && !l.special && (r.byHand || r.confirmedAt)) continue;
      // Rows from before had no date, and some were for Home, Away or a log that's been removed: the logs below put back the rest.
      await ctx.db.delete("locationDrinks", r._id);
      removed++;
    }
    const logs = await ctx.db.query("visitDrinks").take(5000);
    for (const log of logs) await serve(ctx, log);
    return { logs: logs.length, removed, served: (await ctx.db.query("locationDrinks").take(5000)).length };
  },
});

/**
 * The four plain drinks, for when you don't know what it is: one tap on Today. Safe on the live database, and to run again.
 * Strengths are the usual ones; 4 cl of a shot, 20 cl of a cocktail.
 *   npx convex run seed:plainDrinks
 */
export const plainDrinks = internalMutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const types = new Map((await ctx.db.query("drinkTypes").take(100)).map((ty) => [ty.name, ty._id]));
    const there = new Map((await ctx.db.query("drinks").take(5000)).filter((d) => d.plain).map((d) => [d.plain, d]));
    let added = 0;
    for (const [plain, name, type, abv] of [["beer", "Blonde", "Beer", 5], ["wine", "Vin", "Wine", 12.5], ["cocktail", "Cocktail", "Cocktail", 10], ["shot", "Shot", "Spirits", 30]] as const) {
      const typeId = types.get(type);
      if (!typeId) throw new Error(`No drink type ${type}: run seed:fillDrinks first.`);
      if (there.has(plain)) continue;
      await ctx.db.insert("drinks", { num: await nextNum(ctx, "drinks"), name, typeId, abv, attributeIds: [], favouriteCount: 0, plain });
      added++;
    }
    return `Plain drinks: ${added} added, ${there.size} already there.`;
  },
});

/** @theo.panier is at that bar with two mates, and wants them there. */
async function wanted(ctx: MutationCtx, userId: Id<"users">, bar: Doc<"locations">) {
  const id = async (username: string) => (await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username)).first())!._id;
  const hostId = await id("theo.panier"), attendeeIds = [await id("hugo_duvel"), await id("ines.hops")], now = Date.now();
  for (const [x, y] of [[userId, hostId], [hostId, userId]] as const) {
    if (!(await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", x).eq("friendId", y)).first())) await ctx.db.insert("friends", { userId: x, friendId: y });
  }
  const visitId = await ctx.db.insert("visits", { userId: hostId, locationId: bar._id, timestamp: now, expires: expiresAfter(now), isPrivate: false, attendeeIds });
  for (const u of attendeeIds) await ctx.db.insert("visitAttendees", { visitId, userId: u });
  for (const o of await ctx.db.query("outings").withIndex("by_user", (q) => q.eq("userId", userId).eq("hostId", hostId)).take(10)) await ctx.db.delete("outings", o._id);
  await ctx.db.insert("outings", { userId, hostId, locationId: bar._id, status: "invited", at: now, expires: expiresAfter(now) });
}

/**
 * Just the invitation, from a made-up mate who's out with others (seed:fakeUsers first). Dev backends only.
 *   npx convex run seed:fakeInvite '{"to":"…"}'
 */
export const fakeInvite = internalMutation({
  args: { to: v.string() },
  handler: async (ctx, { to }) => {
    if (env.DEV_EMAIL_INBOX !== "1") throw new Error("Made-up invitations are for dev backends only.");
    const me = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", to)).first();
    const bar = (await ctx.db.query("locations").take(500)).filter((l) => l.osmId && !l.special)[5];
    if (!me || !bar) throw new Error("No such user, or no bars.");
    await wanted(ctx, me._id, bar);
    await ctx.db.insert("notifications", { userId: me._id, body: "(made up)", kind: "invite", actor: "theo.panier", place: bar.name, placeNum: bar.num });
    return `@theo.panier wants @${to} at ${bar.name}.`;
  },
});

/**
 * One of the made-up mates says yes (or `no`) to an invitation, as with the real buttons. Dev backends only.
 *   npx convex run seed:fakeYes '{"who":"ines.v60","to":"…"}'
 */
export const fakeYes = internalMutation({
  args: { who: v.string(), to: v.string(), no: v.optional(v.boolean()) },
  handler: async (ctx, { who, to, no }) => {
    if (env.DEV_EMAIL_INBOX !== "1" || !FAKE_USERS.some((f) => f.username === who)) throw new Error("Made-up people on dev backends only.");
    const byName = (username: string) => ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username)).first();
    const guest = await byName(who), host = await byName(to);
    if (!guest || !host) throw new Error("No such user.");
    const had = await ctx.db.query("outings").withIndex("by_user", (q) => q.eq("userId", guest._id).eq("hostId", host._id)).first();
    const place = had && !had.left && had.expires > Date.now() ? await ctx.db.get("locations", had.locationId) : null;
    if (!had || !place) return `@${to} hasn't invited @${who}.`;
    if (no) { await ctx.db.patch("outings", had._id, { left: true }); return `@${who} said not today.`; }
    await go(ctx, guest, host._id, place, had.expires, had);
    return `@${who} is on the way to ${place.name}.`;
  },
});

/**
 * For trying the review screen, caps and notifications: suggestions from the made-up people (seed:fakeUsers first), and
 * for `to`, notifications and a few caps. Dev backends only. What they add is named "Test …": seed:removeTestData clears
 * it. `remove` takes back the rest, except what was approved, which has changed the places for good.
 *   npx convex run seed:fakeReview '{"to":"…"}'
 */
export const fakeReview = internalMutation({
  args: { to: v.string(), remove: v.optional(v.boolean()) },
  handler: async (ctx, { to, remove }) => {
    if (env.DEV_EMAIL_INBOX !== "1") throw new Error("Made-up suggestions are for dev backends only.");
    const byName = (username: string) => ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username)).first();
    const me = await byName(to);
    if (!me) throw new Error(`No user @${to}.`);
    const FAKE = "(made up)";
    if (remove) {
      const edits = (await ctx.db.query("edits").take(5000)).filter((e) => e.reason === FAKE && (e.userId === me._id || e.status === "waiting"));
      const notes = (await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", me._id)).take(5000)).filter((n) => n.body === FAKE);
      for (const e of edits) {
        const l = e.status === "waiting" && e.menu ? await ctx.db.query("locations").withIndex("by_num", (q) => q.eq("num", e.num)).unique() : null;
        for (const d of l ? e.menu! : []) {
          const on = await ctx.db.query("locationDrinks").withIndex("by_location", (q) => q.eq("locationId", l!._id).eq("drinkId", d.drinkId)).first();
          if (on) await ctx.db.delete("locationDrinks", on._id);
        }
        await ctx.db.delete("edits", e._id);
      }
      for (const n of notes) await ctx.db.delete("notifications", n._id);
      const host = await byName("theo.panier");
      for (const o of host ? await ctx.db.query("outings").withIndex("by_user", (q) => q.eq("userId", me._id).eq("hostId", host._id)).take(10) : []) await ctx.db.delete("outings", o._id);
      return `Removed ${edits.length} suggestions and caps, ${notes.length} notifications.`;
    }
    const who = async (username: string) => (await byName(username)) ?? (() => { throw new Error("Run seed:fakeUsers first."); })();
    const bars = (await ctx.db.query("locations").take(5000)).filter((l) => l.osmId && !l.special && !l.instagram && !l.wifi).slice(0, 8);
    const beers = (await ctx.db.query("drinks").take(5000)).filter((d) => d.brewery && !d.name.startsWith("Test ")).slice(0, 40);
    if (bars.length < 8 || beers.length < 8) throw new Error("Not enough bars or drinks here.");
    const MIN = 60_000, now = Date.now();
    let minutes = 200;
    const suggest = async (username: string, e: Pick<Doc<"edits">, "kind" | "num" | "added" | "changes"> & { menu?: Doc<"edits">["menu"] }) =>
      await ctx.db.insert("edits", { ...e, userId: (await who(username))._id, status: "waiting", at: now - (minutes -= 20) * MIN, reason: FAKE });

    // One of each kind, from a good new bar to something silly.
    const place = await nextNum(ctx, "locations"), silly = await nextNum(ctx, "locations"), drink = await nextNum(ctx, "drinks");
    const type = bars.find((l) => l.typeId)?.typeId;
    const full = await ctx.db.insert("locations", { num: place, name: "Test Bar des Dockers", typeId: type, address: "12 Quai de la Joliette", postcode: "13002", city: "Marseille", latitude: 43.3045, longitude: 5.3662, website: "https://example.com", instagram: "bardesdockers", attributeIds: bars.flatMap((l) => l.attributeIds).slice(0, 1), favouriteCount: 0 });
    await ctx.db.insert("openingHours", { num: await nextNum(ctx, "openingHours"), locationId: full, days: [2, 3, 4, 5, 6], openTime: "17:00", closeTime: "01:00" });
    await suggest("lea.mrs", { kind: "place", num: place, added: true, changes: [] });
    await ctx.db.insert("locations", { num: silly, name: "Test asdfgh lol", city: "Marseille", attributeIds: [], favouriteCount: 0 });
    await suggest("yanis_vp", { kind: "place", num: silly, added: true, changes: [] });
    await ctx.db.insert("drinks", { num: drink, name: "Test Blonde du Panier", brewery: "Brasserie du Panier", abv: 5.2, typeId: beers[0].typeId, subtypeId: beers[0].subtypeId, countryId: beers[0].countryId, attributeIds: [], favouriteCount: 0 });
    await suggest("ines.hops", { kind: "drink", num: drink, added: true, changes: [] });
    await suggest("karim13", { kind: "place", num: bars[0].num, added: false, changes: [{ field: "happy", from: [], to: [{ days: [1, 2, 3, 4, 5], open_time: "18:00", close_time: "20:00" }] }] });
    await suggest("hugo_duvel", { kind: "place", num: bars[1].num, added: false, changes: [{ field: "instagram", from: null, to: "un.bar.marseille" }] });
    await suggest("yanis_vp", { kind: "place", num: bars[2].num, added: false, changes: [{ field: "wifi", from: null, to: "caca boudin" }] });
    const menu = [];
    for (const d of beers) {
      if (menu.length === 3) break;
      const on = await ctx.db.query("locationDrinks").withIndex("by_location", (q) => q.eq("locationId", bars[3]._id).eq("drinkId", d._id)).first();
      if (on) continue;
      await ctx.db.insert("locationDrinks", { locationId: bars[3]._id, drinkId: d._id, byHand: true, confirmedAt: now });
      menu.push({ drinkId: d._id, gone: false });
    }
    if (menu.length) await suggest("sam_stout", { kind: "place", num: bars[3].num, added: true, changes: [], menu });

    // Caps of their own, and what they'd have been told.
    const caps = [["place", bars[4], "white"], ["drink", beers[4], "blue"], ["menu", bars[5], "red"], ["place", bars[6], "black"], ["drink", beers[5], "gold"]] as const;
    for (const [i, [what, row, cap]] of caps.entries()) {
      const kind = what === "drink" ? "drink" as const : "place" as const;
      await ctx.db.insert("edits", { kind, num: row.num, added: what === "menu", userId: me._id, status: "approved", changes: [], ...(what === "menu" ? { menu: [] } : {}), at: now - (i + 2) * 1440 * MIN, cap, reason: FAKE });
      await ctx.db.insert("notifications", { userId: me._id, body: FAKE, kind: what === "menu" || i === 3 ? "cap" : "edit_ok", place: row.name, ...(kind === "place" ? { placeNum: row.num } : { drinkNum: row.num }), cap, capFor: what });
    }
    const tell = (n: Omit<Doc<"notifications">, "_id" | "_creationTime" | "userId" | "body">) => ctx.db.insert("notifications", { userId: me._id, body: FAKE, ...n });
    await tell({ kind: "edit_no", place: bars[7].name, placeNum: bars[7].num, reason: "Déjà à jour" });
    await tell({ kind: "nearby", actor: "camille.rouge", place: bars[4].name, placeNum: bars[4].num, drink: "Bandol rouge", metres: 200 });
    await wanted(ctx, me._id, bars[5]);
    await tell({ kind: "invite", actor: "theo.panier", place: bars[5].name, placeNum: bars[5].num });
    const sofia = await who("sofia_gt");
    // Answering a cheers is for mates.
    for (const [x, y] of [[me._id, sofia._id], [sofia._id, me._id]] as const) {
      if (!(await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", x)).take(1000)).some((f) => f.friendId === y)) await ctx.db.insert("friends", { userId: x, friendId: y });
    }
    const raised = await ctx.db.query("cheers").withIndex("by_user", (q) => q.eq("userId", sofia._id).eq("friendId", me._id)).unique();
    if (raised) await ctx.db.patch("cheers", raised._id, { at: now }); else await ctx.db.insert("cheers", { userId: sofia._id, friendId: me._id, at: now });
    await tell({ kind: "cheers", actor: "sofia_gt" });
    // The last one the real way: it also goes to their phone, if it gets notifications.
    await notify(ctx, { userId: me._id, body: FAKE, kind: "review", actor: "sam_stout", place: bars[3].name, placeNum: bars[3].num });
    return `${menu.length ? 7 : 6} suggestions to review, 5 caps and 10 notifications for @${to}.`;
  },
});

/**
 * For trying Settings, Boilà caps: three of the made-up people (seed:fakeUsers) have the points and wait for an answer,
 * one has the cap. The admins get the notifications. Dev backends only.
 *   npx convex run seed:fakeEditors
 *   npx convex run seed:fakeEditors '{"remove":true}'
 */
export const fakeEditors = internalMutation({
  args: { remove: v.optional(v.boolean()) },
  handler: async (ctx, { remove }) => {
    if (env.DEV_EMAIL_INBOX !== "1") throw new Error("Made-up people are for dev backends only.");
    const FAKE = "(made up editor)", MIN = 60_000, now = Date.now();
    const PEOPLE = [
      { username: "ines.hops", state: "asked", caps: ["gold", "black", "blue", "blue", "red", "white", "white"] },
      { username: "karim13", state: "asked", caps: ["gold", "gold", "red", "white"] },
      { username: "camille.rouge", state: "asked", caps: ["black", "black", "black", "blue", "blue", "red", "red", "white"] },
      { username: "theo.panier", state: "yes", caps: ["gold", "gold", "black", "blue", "red", "red", "white", "white"] },
    ] as const;
    const bars = (await ctx.db.query("locations").take(200)).filter((l) => !l.special && !l.name.startsWith("Test ")).slice(0, 12);
    const beers = (await ctx.db.query("drinks").take(200)).filter((d) => !d.name.startsWith("Test ")).slice(0, 12);
    if (bars.length < 12 || beers.length < 12) throw new Error("Not enough bars or drinks here.");
    const admins = await ctx.db.query("users").withIndex("by_admin", (q) => q.eq("isAdmin", true)).take(20);
    for (const p of PEOPLE) {
      const u = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", p.username)).first();
      if (!u) throw new Error("Run seed:fakeUsers first.");
      // From the start each time, so running it again changes nothing.
      for (const x of await ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", u._id).eq("status", "approved")).take(1000)) if (x.reason === FAKE) await ctx.db.delete("edits", x._id);
      for (const who of [u, ...admins]) for (const n of await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", who._id)).order("desc").take(1000)) {
        if (n.body === FAKE && (who._id === u._id || n.actor === p.username)) await ctx.db.delete("notifications", n._id);
      }
      await ctx.db.patch("users", u._id, { editor: remove ? undefined : p.state });
      if (remove) continue;
      for (const [i, cap] of p.caps.entries()) {
        const drink = i % 3 === 1;
        await ctx.db.insert("edits", { kind: drink ? "drink" : "place", num: (drink ? beers : bars)[i].num, added: false, userId: u._id, status: "approved", changes: [], at: now - (i + 1) * 1440 * MIN, cap, reason: FAKE });
      }
      if (p.state === "asked") for (const admin of admins) await notify(ctx, { userId: admin._id, kind: "editor_ask", actor: p.username, body: FAKE });
    }
    return remove ? "Removed." : `${PEOPLE.filter((p) => p.state === "asked").length} people with ${EDITOR_POINTS} points or more to decide on, 1 with the Boilà cap.`;
  },
});
