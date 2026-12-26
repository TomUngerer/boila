/**
 * Sample data for an empty deployment: reference tables, a few drinks and
 * some clearly-labelled test venues in Marseille. Safe to run twice (it
 * stops if drink types already exist).
 *
 *   npx convex run seed:all
 */
import { internalMutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { COUNTRIES } from "./lib/countries";
import { nextNum } from "./lib/ids";
import marseilleData from "./data/marseille-bars.json";

const FR: Record<string, string> = {
  Beer: "Bière", Wine: "Vin", Cider: "Cidre", Spirits: "Spiritueux", Cocktail: "Cocktail", Soft: "Sans alcool",
  Lager: "Blonde (lager)", "Pale ale": "Pale ale", IPA: "IPA", Stout: "Stout", Wheat: "Blanche", Sour: "Sour",
  Red: "Rouge", White: "Blanc", "Rosé": "Rosé", Sparkling: "Pétillant", Dry: "Brut", Sweet: "Doux",
  Pastis: "Pastis", Whisky: "Whisky", Gin: "Gin", Rum: "Rhum",
  Bar: "Bar", Pub: "Pub", "Craft beer bar": "Bar à bières", "Wine bar": "Bar à vin", Brewery: "Brasserie artisanale",
  Restaurant: "Restaurant", Club: "Boîte de nuit", Café: "Café", Shop: "Cave",
};

const DRINK_TYPES: Record<string, string[]> = {
  Beer: ["Lager", "Pale ale", "IPA", "Stout", "Wheat", "Sour"],
  Wine: ["Red", "White", "Rosé", "Sparkling"],
  Cider: ["Dry", "Sweet"],
  Spirits: ["Pastis", "Whisky", "Gin", "Rum"],
};

const LOCATION_TYPES = ["Bar", "Pub", "Craft beer bar", "Wine bar", "Brewery", "Restaurant", "Club", "Café", "Shop"];

/** Font Awesome 5 names, as the app's attribute icons. */
const ATTRIBUTES: { type: "location" | "drink"; name: string; icon: string; description: string }[] = [
  { type: "location", name: "Terrace", icon: "umbrella-beach", description: "Seats outside." },
  { type: "location", name: "Wi-Fi", icon: "wifi", description: "Free Wi-Fi for customers." },
  { type: "location", name: "Food", icon: "utensils", description: "Serves food." },
  { type: "location", name: "Live music", icon: "music", description: "Bands or DJs on some nights." },
  { type: "location", name: "Sports on TV", icon: "tv", description: "Shows the match." },
  { type: "location", name: "Dog friendly", icon: "dog", description: "Dogs welcome." },
  { type: "location", name: "Card payment", icon: "credit-card", description: "Takes cards." },
  { type: "location", name: "Wheelchair access", icon: "wheelchair", description: "Step-free entrance." },
  { type: "location", name: "Board games", icon: "dice", description: "Games to borrow." },
  { type: "location", name: "Smoking area", icon: "smoking", description: "Somewhere to smoke." },
  { type: "drink", name: "Organic", icon: "leaf", description: "Certified organic." },
  { type: "drink", name: "Gluten free", icon: "bread-slice", description: "Made without gluten." },
  { type: "drink", name: "Local", icon: "map-marker-alt", description: "Brewed or made in Provence." },
];

const DRINKS: { name: string; brewery?: string; country: string; subtype: string; abv: number }[] = [
  { name: "1664", brewery: "Kronenbourg", country: "France", subtype: "Lager", abv: 5.5 },
  { name: "Heineken", brewery: "Heineken", country: "Netherlands", subtype: "Lager", abv: 5 },
  { name: "Leffe Blonde", brewery: "Leffe", country: "Belgium", subtype: "Pale ale", abv: 6.6 },
  { name: "Hoegaarden", brewery: "Hoegaarden", country: "Belgium", subtype: "Wheat", abv: 4.9 },
  { name: "Guinness Draught", brewery: "Guinness", country: "Ireland", subtype: "Stout", abv: 4.2 },
  { name: "Test IPA du Port", brewery: "Test brewery", country: "France", subtype: "IPA", abv: 6.2 },
  { name: "Test Rosé de Provence", country: "France", subtype: "Rosé", abv: 12.5 },
  { name: "Test Pastis", country: "France", subtype: "Pastis", abv: 45 },
];

/** Test venues around the Vieux-Port. Not real places: names say "Test". */
const LOCATIONS: { name: string; address: string; postcode: string; lat: number; lng: number; type: string; attrs: string[] }[] = [
  { name: "Test Bar du Port", address: "1 Quai du Port", postcode: "13002", lat: 43.2961, lng: 5.3727, type: "Bar", attrs: ["Terrace", "Card payment", "Sports on TV"] },
  { name: "Test Brasserie Panier", address: "2 Rue du Panier", postcode: "13002", lat: 43.2994, lng: 5.3683, type: "Pub", attrs: ["Food", "Wi-Fi"] },
  { name: "Test Cave Noailles", address: "12 Rue des Feuillants", postcode: "13001", lat: 43.2967, lng: 5.3812, type: "Wine bar", attrs: ["Terrace", "Live music"] },
  { name: "Test Craft Cours Julien", address: "20 Cours Julien", postcode: "13006", lat: 43.2938, lng: 5.3838, type: "Craft beer bar", attrs: ["Board games", "Dog friendly", "Wi-Fi"] },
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

    for (const l of LOCATIONS) {
      await ctx.db.insert("locations", {
        num: await nextNum(ctx, "locations"),
        name: l.name,
        address: l.address,
        city: "Marseille",
        postcode: l.postcode,
        latitude: l.lat,
        longitude: l.lng,
        typeId: locationTypes.get(l.type),
        attributeIds: l.attrs.map((a) => attributes.get(a)!),
        favouriteCount: 0,
      });
    }
    return "Seeded.";
  },
});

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
    const types = new Map((await ctx.db.query("locationTypes").take(100)).map((t) => [t.name, t._id]));
    const amenities = new Map((await ctx.db.query("attributes").take(200)).filter((a) => a.type === "location").map((a) => [a.name, a._id]));
    if (!types.size) throw new Error("No place types yet: run seed:all first.");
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
