/**
 * What a place serves, and where to find a drink. Anyone signed in can add to it or say something has gone: it's live
 * at once, and an admin looks it over afterwards (edits.ts).
 */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { drinkShape } from "./catalog";
import { requireEditor } from "./lib/auth";
import { byNum, iso, mustNum } from "./lib/ids";
import { loggedThere, onMenu } from "./lib/menu";
import { tellLive } from "./lib/notify";
import { locationShape } from "./places";

const lang = v.optional(v.string());
const MAX_AT_ONCE = 50;
/** One person's changes to one place before an admin has looked. */
const MAX_WAITING = 200;

/** What a place serves, last confirmed first. */
export const drinksAt = query({
  args: { place: v.number(), language: lang },
  handler: async (ctx, { place, language }) => {
    const l = await byNum(ctx, "locations", place);
    if (!l || l.special) return [];
    const rows = (await ctx.db.query("locationDrinks").withIndex("by_location", (q) => q.eq("locationId", l._id)).take(500)).filter((r) => r.goneAt === undefined);
    const out = [];
    for (const r of rows.sort((a, b) => (b.confirmedAt ?? 0) - (a.confirmedAt ?? 0))) {
      const d = await ctx.db.get("drinks", r.drinkId);
      if (d) out.push({ ...(await drinkShape(ctx, d, language)), confirmed_at: r.confirmedAt ? iso(r.confirmedAt) : null });
    }
    return out;
  },
});

/** Where to find a drink. The phone puts the nearest first. */
export const placesWith = query({
  args: { drink: v.number(), language: lang },
  handler: async (ctx, { drink, language }) => {
    const d = await byNum(ctx, "drinks", drink);
    if (!d) return [];
    const out = [];
    for (const r of await ctx.db.query("locationDrinks").withIndex("by_drink", (q) => q.eq("drinkId", d._id)).take(500)) {
      const l = r.goneAt === undefined ? await ctx.db.get("locations", r.locationId) : null;
      if (l && !l.special) out.push({ ...(await locationShape(ctx, l, language, false)), confirmed_at: r.confirmedAt ? iso(r.confirmedAt) : null });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** For Explore: how many places serve each drink, by the drink's number. */
export const placeCounts = query({
  args: {},
  returns: v.record(v.string(), v.number()),
  handler: async (ctx) => {
    const special = new Set<string>();
    for (const kind of ["home", "away"] as const) {
      const l = await ctx.db.query("locations").withIndex("by_special", (q) => q.eq("special", kind)).first();
      if (l) special.add(l._id);
    }
    const n = new Map<Id<"drinks">, number>();
    for (const r of await ctx.db.query("locationDrinks").take(8000)) {
      if (r.goneAt === undefined && !special.has(r.locationId)) n.set(r.drinkId, (n.get(r.drinkId) ?? 0) + 1);
    }
    const out: Record<string, number> = {};
    for (const [id, count] of n) {
      const d = await ctx.db.get("drinks", id);
      if (d) out[String(d.num)] = count;
    }
    return out;
  },
});

async function bar(ctx: MutationCtx, num: number) {
  const l = await mustNum(ctx, "locations", num);
  if (l.special) throw new ConvexError({ code: "BAD_PLACE", message: "Only a real place has a menu." });
  return l;
}

/** Tell the admins' list. Doing something and undoing it before they've looked leaves nothing to read. */
async function note(ctx: MutationCtx, me: Doc<"users">, l: Doc<"locations">, items: { drinkId: Id<"drinks">; gone: boolean }[]) {
  if (me.isAdmin || !items.length) return;
  const place = l.num;
  const waiting = (await ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", me._id).eq("status", "waiting").eq("added", true)).take(500))
    .find((e) => e.kind === "place" && e.num === place && e.menu);
  let menu = waiting?.menu ?? [];
  for (const x of items) {
    const undone = menu.some((m) => m.drinkId === x.drinkId && m.gone !== x.gone);
    menu = menu.filter((m) => m.drinkId !== x.drinkId);
    if (!undone) menu.push(x);
  }
  if (menu.length > MAX_WAITING) throw new ConvexError({ code: "TOO_MANY", message: "Too many suggestions waiting." });
  if (!menu.length) { if (waiting) await ctx.db.delete("edits", waiting._id); return; }
  if (waiting) await ctx.db.patch("edits", waiting._id, { menu, at: Date.now() });
  else {
    await ctx.db.insert("edits", { kind: "place", num: place, added: true, userId: me._id, status: "waiting", changes: [], menu, at: Date.now() });
    await tellLive(ctx, me, { kind: "place", num: place, name: l.name });
  }
}

/** These are served here. One that's already on the list is confirmed. */
export const add = mutation({
  args: { place: v.number(), drinks: v.array(v.number()) },
  returns: v.null(),
  handler: async (ctx, { place, drinks }) => {
    const me = await requireEditor(ctx);
    const l = await bar(ctx, place);
    if (drinks.length > MAX_AT_ONCE) throw new ConvexError({ code: "TOO_MANY", message: "Too many drinks at once." });
    const added = [];
    for (const num of new Set(drinks)) {
      const d = await mustNum(ctx, "drinks", num);
      if (d.plain) continue;
      const row = await onMenu(ctx, l._id, d._id);
      if (!row) await ctx.db.insert("locationDrinks", { locationId: l._id, drinkId: d._id, byHand: true, confirmedAt: Date.now() });
      else await ctx.db.patch("locationDrinks", row._id, { confirmedAt: Date.now(), ...(row.goneAt !== undefined ? { goneAt: undefined, byHand: true } : {}) });
      if (!row || row.goneAt !== undefined) added.push({ drinkId: d._id, gone: false });
    }
    await note(ctx, me, l, added);
    return null;
  },
});

/** Not there any more; `gone: false` takes that back. */
export const setGone = mutation({
  args: { place: v.number(), drink: v.number(), gone: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { place, drink, gone }) => {
    const me = await requireEditor(ctx);
    const l = await bar(ctx, place);
    const d = await mustNum(ctx, "drinks", drink);
    const row = await onMenu(ctx, l._id, d._id);
    if (!row || (row.goneAt !== undefined) === gone) return null;
    await ctx.db.patch("locationDrinks", row._id, { goneAt: gone ? Date.now() : undefined });
    await note(ctx, me, l, [{ drinkId: d._id, gone }]);
    return null;
  },
});

/** An admin says no: what was added comes off, what was taken off comes back. */
export async function revertMenu(ctx: MutationCtx, e: Doc<"edits">) {
  const l = await byNum(ctx, "locations", e.num);
  if (!l) return;
  for (const { drinkId, gone } of e.menu ?? []) {
    const row = await onMenu(ctx, l._id, drinkId);
    if (!row) continue;
    if (gone) await ctx.db.patch("locationDrinks", row._id, { goneAt: undefined });
    // Someone has had it there since: then it is served.
    else if (await loggedThere(ctx, l._id, drinkId)) await ctx.db.patch("locationDrinks", row._id, { byHand: undefined });
    else await ctx.db.delete("locationDrinks", row._id);
  }
}
