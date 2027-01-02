import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Someone has been there, or it's on a pub crawl: such a place stays, so nobody's calendar, stats or crawl gets a hole in it. */
export async function placeUsed(ctx: QueryCtx, l: Doc<"locations">) {
  for (const table of ["visits", "visitDrinks"] as const) {
    if (await ctx.db.query(table).withIndex("by_location_time", (q) => q.eq("locationId", l._id)).first()) return true;
  }
  return (await ctx.db.query("crawls").take(500)).some((c) => c.locationIds.includes(l._id));
}

/** The place and what hangs off it. Check placeUsed first. Suggestions about it go too, but not the approved ones: they earned caps. */
export async function removePlace(ctx: MutationCtx, l: Doc<"locations">) {
  for (const table of ["openingHours", "happyHours", "favouriteLocations", "dislikedLocations", "beenLocations", "locationDrinks"] as const) {
    for (const r of await ctx.db.query(table).withIndex("by_location", (q: any) => q.eq("locationId", l._id)).take(1000)) await ctx.db.delete(table, r._id as any);
  }
  for (const e of await ctx.db.query("edits").withIndex("by_target", (q) => q.eq("kind", "place").eq("num", l.num)).take(500)) {
    if (e.status === "waiting") await ctx.db.delete("edits", e._id);
  }
  await ctx.db.delete("locations", l._id);
}
