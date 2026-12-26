/**
 * Locations and their opening and happy hours (api/locations in the app).
 */
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { requireMember } from "./lib/auth";
import { byNum, manyByNum, mustNum, nameIn, nextNum } from "./lib/ids";

const lang = v.optional(v.string());

export async function locationShape(ctx: QueryCtx, l: Doc<"locations">, language?: string, full = true) {
  const type = l.typeId ? await ctx.db.get("locationTypes", l.typeId) : null;
  const attrs = [];
  for (const a of l.attributeIds) {
    const doc = await ctx.db.get("attributes", a);
    if (doc) attrs.push(doc.num);
  }
  return {
    id: l.num,
    name: l.name,
    address: l.address ?? null,
    city: l.city ?? null,
    postcode: l.postcode ?? null,
    latitude: l.latitude ?? null,
    longitude: l.longitude ?? null,
    attributes: attrs,
    type: type ? { id: type.num, name: nameIn(type, language) } : null,
    favourite_count: l.favouriteCount,
    ...(full ? { wifi: l.wifi ?? null, website: l.website ?? null, instagram: l.instagram ?? null } : {}),
  };
}

export const location = query({
  args: { id: v.union(v.number(), v.null()), language: lang },
  handler: async (ctx, args) => {
    const l = await byNum(ctx, "locations", args.id);
    return l ? await locationShape(ctx, l, args.language) : null;
  },
});

export const locationList = query({
  args: { language: lang, withCoordsOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("locations").take(3000);
    const out = [];
    for (const l of rows) {
      if (args.withCoordsOnly && (l.latitude === undefined || l.longitude === undefined)) continue;
      out.push(await locationShape(ctx, l, args.language, false));
    }
    return out;
  },
});

export const locationCount = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("locations").take(10000)).filter((l) => !l.special).length,
});

export const locationListByIds = query({
  args: { ids: v.array(v.number()), language: lang },
  handler: async (ctx, args) => {
    const rows = await manyByNum(ctx, "locations", args.ids);
    const out = [];
    for (const l of rows) out.push(await locationShape(ctx, l, args.language, false));
    return out;
  },
});

const str = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim() : undefined);
const num = (x: unknown) => {
  const n = typeof x === "string" ? parseFloat(x) : typeof x === "number" ? x : NaN;
  return Number.isFinite(n) ? n : undefined;
};

async function locationFields(ctx: QueryCtx, a: Record<string, unknown>) {
  const out: Partial<Doc<"locations">> = {};
  if ("name" in a) {
    const name = str(a.name);
    if (!name) throw new ConvexError({ code: "NAME", message: "A place needs a name." });
    out.name = name;
  }
  for (const k of ["address", "city", "postcode", "wifi", "website", "instagram", "phone"] as const) {
    if (k in a) out[k] = str(a[k]);
  }
  if ("latitude" in a) out.latitude = num(a.latitude);
  if ("longitude" in a) out.longitude = num(a.longitude);
  if ("type" in a) {
    const t = a.type && typeof a.type === "object" ? (a.type as { id: number }).id : (a.type as number | null);
    out.typeId = (await byNum(ctx, "locationTypes", t))?._id;
  }
  if ("attributes" in a) {
    out.attributeIds = (await manyByNum(ctx, "attributes", (a.attributes as number[] | null) ?? [])).map((x) => x._id);
  }
  return out;
}

export const insertLocation = mutation({
  args: { data: v.any(), language: lang },
  handler: async (ctx, args) => {
    await requireMember(ctx);
    const f = await locationFields(ctx, args.data ?? {});
    if (!f.name) throw new ConvexError({ code: "NAME", message: "A place needs a name." });
    const n = await nextNum(ctx, "locations");
    const id = await ctx.db.insert("locations", { attributeIds: [], favouriteCount: 0, ...f, name: f.name, num: n });
    return await locationShape(ctx, (await ctx.db.get("locations", id))!, args.language);
  },
});

export const updateLocation = mutation({
  args: { id: v.number(), data: v.any(), language: lang },
  handler: async (ctx, args) => {
    await requireMember(ctx);
    const l = await mustNum(ctx, "locations", args.id);
    const { id: _ignore, ...rest } = (args.data ?? {}) as Record<string, unknown>;
    await ctx.db.patch("locations", l._id, await locationFields(ctx, rest));
    return await locationShape(ctx, (await ctx.db.get("locations", l._id))!, args.language);
  },
});

// ----------------------------------------------------------------- hours

const hoursShape = (h: Doc<"openingHours"> | Doc<"happyHours">, locationNum: number) => ({
  id: h.num,
  location_id: locationNum,
  days: h.days,
  open_time: h.openTime,
  close_time: h.closeTime,
});

export const openingHours = query({
  args: { locationId: v.union(v.number(), v.null()) },
  handler: async (ctx, args) => {
    const l = await byNum(ctx, "locations", args.locationId);
    if (!l) return [];
    const rows = await ctx.db.query("openingHours").withIndex("by_location", (q) => q.eq("locationId", l._id)).take(50);
    return rows.map((h) => hoursShape(h, l.num));
  },
});

export const happyHours = query({
  args: { locationId: v.union(v.number(), v.null()) },
  handler: async (ctx, args) => {
    const l = await byNum(ctx, "locations", args.locationId);
    if (!l) return [];
    const rows = await ctx.db.query("happyHours").withIndex("by_location", (q) => q.eq("locationId", l._id)).take(50);
    return rows.map((h) => hoursShape(h, l.num));
  },
});

const hoursInput = v.array(
  v.object({
    open_time: v.string(),
    close_time: v.string(),
    days: v.array(v.number()),
    id: v.optional(v.any()),
    location_id: v.optional(v.any()),
  }),
);

async function replaceHours(ctx: MutationCtx, table: "openingHours" | "happyHours", locationNum: number, data: { open_time: string; close_time: string; days: number[] }[]) {
  await requireMember(ctx);
  const l = await mustNum(ctx, "locations", locationNum);
  const old = await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", l._id)).take(100);
  for (const o of old) await ctx.db.delete(table, o._id);
  for (const h of data) {
    await ctx.db.insert(table, {
      num: await nextNum(ctx, table),
      locationId: l._id,
      days: h.days,
      openTime: h.open_time,
      closeTime: h.close_time,
    });
  }
  return locationNum;
}

export const updateOpeningHours = mutation({
  args: { id: v.number(), data: hoursInput },
  handler: (ctx, args) => replaceHours(ctx, "openingHours", args.id, args.data),
});

export const updateHappyHours = mutation({
  args: { id: v.number(), data: hoursInput },
  handler: (ctx, args) => replaceHours(ctx, "happyHours", args.id, args.data),
});
