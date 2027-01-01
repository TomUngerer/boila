/** What each place serves (locationDrinks): filled by what people log there, and by hand (menus.ts). Never says who. */
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export const onMenu = (ctx: QueryCtx, locationId: Id<"locations">, drinkId: Id<"drinks">) =>
  ctx.db.query("locationDrinks").withIndex("by_location", (q) => q.eq("locationId", locationId).eq("drinkId", drinkId)).first();

export const loggedThere = async (ctx: QueryCtx, locationId: Id<"locations">, drinkId: Id<"drinks">) =>
  (await ctx.db.query("visitDrinks").withIndex("by_location_drink", (q) => q.eq("locationId", locationId).eq("drinkId", drinkId)).first()) !== null;

/** Someone had this here: it's served, and was on that date. Home, Away, hidden visits and ninjas leave no trace. */
export async function serve(ctx: MutationCtx, log: Pick<Doc<"visitDrinks">, "_id" | "visitId" | "userId" | "locationId" | "drinkId" | "timestamp">) {
  const [place, visit, user] = [await ctx.db.get("locations", log.locationId), await ctx.db.get("visits", log.visitId), await ctx.db.get("users", log.userId)];
  if (!place || place.special || !visit || visit.isPrivate || user?.ninja) return;
  if ((await ctx.db.get("drinks", log.drinkId))?.plain) return; // "a lager" says nothing about what they pour
  const row = await onMenu(ctx, log.locationId, log.drinkId);
  if (!row) {
    await ctx.db.insert("locationDrinks", { locationId: log.locationId, drinkId: log.drinkId, visitDrinkId: log._id, confirmedAt: log.timestamp });
    return;
  }
  // An old evening added late doesn't bring back what has gone since.
  await ctx.db.patch("locationDrinks", row._id, {
    confirmedAt: Math.max(row.confirmedAt ?? 0, log.timestamp),
    ...(row.goneAt !== undefined && log.timestamp > row.goneAt ? { goneAt: undefined } : {}),
  });
}

/** A log was removed or corrected: what was only on the list because of it goes too. Call it once the log is gone. */
export async function unserve(ctx: MutationCtx, locationId: Id<"locations">, drinkId: Id<"drinks">) {
  const row = await onMenu(ctx, locationId, drinkId);
  if (row && !row.byHand && !(await loggedThere(ctx, locationId, drinkId))) await ctx.db.delete("locationDrinks", row._id);
}
