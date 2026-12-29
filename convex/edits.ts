/**
 * Corrections to places and drinks. An admin's go live at once; anyone else's wait here until an admin approves them.
 * What members add (a new place or drink) shows straight away, and is listed here too, to look over.
 */
import { ConvexError, v, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { drinkFields } from "./catalog";
import { getMember, requireAdmin, requireEditor } from "./lib/auth";
import { notify } from "./lib/notify";
import { byNum, iso, nameIn } from "./lib/ids";
import { editKind, editValue } from "./schema";
import { revertMenu } from "./menus";
import { addHours, locationFields } from "./places";

type Kind = Infer<typeof editKind>;
type Value = Infer<typeof editValue>;
type Hours = { days: number[]; open_time: string; close_time: string }[];
type Values = Record<string, Value>;

/** How many places and drinks one person can have waiting. */
const MAX_WAITING = 10;
const PLACE_TEXT = ["name", "address", "postcode", "city", "wifi", "website", "instagram"] as const;

const bad = (message: string) => new ConvexError({ code: "BAD_EDIT", message });

// ------------------------------------------------------- what's there now

async function hoursOf(ctx: QueryCtx, table: "openingHours" | "happyHours", locationId: Id<"locations">): Promise<Hours> {
  const rows = await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", locationId)).take(50);
  return rows.map((h) => ({ days: h.days, open_time: h.openTime, close_time: h.closeTime }));
}

async function find(ctx: QueryCtx, kind: Kind, num: number) {
  return kind === "place" ? await byNum(ctx, "locations", num) : await byNum(ctx, "drinks", num);
}

const numsOf = async (ctx: QueryCtx, ids: Id<"attributes">[]) =>
  (await Promise.all(ids.map((id) => ctx.db.get("attributes", id)))).flatMap((a) => (a ? [a.num] : []));

/** Everything a form can change, as the form sends it. Null when it's gone. */
async function valuesOf(ctx: QueryCtx, kind: Kind, num: number): Promise<Values | null> {
  if (kind === "place") {
    const l = await byNum(ctx, "locations", num);
    if (!l || l.special) return null;
    const type = l.typeId ? await ctx.db.get("locationTypes", l.typeId) : null;
    const text = Object.fromEntries(PLACE_TEXT.map((k) => [k, l[k] ?? null]));
    return {
      ...text, type: type?.num ?? null, latitude: l.latitude ?? null, longitude: l.longitude ?? null,
      attributes: await numsOf(ctx, l.attributeIds),
      opening: await hoursOf(ctx, "openingHours", l._id), happy: await hoursOf(ctx, "happyHours", l._id),
    };
  }
  const d = await byNum(ctx, "drinks", num);
  if (!d) return null;
  const sub = d.subtypeId ? await ctx.db.get("drinkSubtypes", d.subtypeId) : null;
  const country = d.countryId ? await ctx.db.get("countries", d.countryId) : null;
  return { name: d.name, brewery: d.brewery ?? null, alcohol_percentage: d.abv ?? null, type: sub?.num ?? null, country: country?.num ?? null, attributes: await numsOf(ctx, d.attributeIds) };
}

const isNumbers = (x: Value): x is number[] => Array.isArray(x) && x.every((n) => typeof n === "number");
const isHours = (x: Value): x is Hours => Array.isArray(x) && x.every((h) => typeof h === "object");

/** "18:00:00" and "18:00" are the same time, and the order of the rows (or amenities) doesn't matter. */
const plain = (x: Value) => JSON.stringify(isNumbers(x) ? [...x].sort((a, b) => a - b) : isHours(x)
  ? x.map((h) => [[...h.days].sort((a, b) => a - b), h.open_time.slice(0, 5), h.close_time.slice(0, 5)]).map((h) => JSON.stringify(h)).sort()
  : x);
const same = (a: Value, b: Value) => plain(a) === plain(b);

/** Only what the forms send, and only values that make sense: this ends up on a page everyone sees. */
async function clean(ctx: QueryCtx, kind: Kind, field: string, x: Value): Promise<Value> {
  if (field === "opening" || field === "happy") {
    if (!isHours(x) || x.length > 14) throw bad("Those hours don't look right.");
    for (const h of x) {
      const time = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
      if (!h.days.length || h.days.some((d) => !Number.isInteger(d) || d < 1 || d > 7) || !time.test(h.open_time) || !time.test(h.close_time)) throw bad("Those hours don't look right.");
    }
    return x;
  }
  if (field === "attributes") {
    if (!isNumbers(x) || x.length > 50) throw bad("Those amenities don't look right.");
    // One that's been retired since the form was opened is just left out.
    const nums = [];
    for (const n of new Set(x)) if ((await byNum(ctx, "attributes", n))?.type === (kind === "place" ? "location" : "drink")) nums.push(n);
    return nums;
  }
  if (["type", "country", "latitude", "longitude", "alcohol_percentage"].includes(field)) {
    if (x === null) return null;
    if (typeof x !== "number" || !Number.isFinite(x)) throw bad("That number doesn't look right.");
    if (field === "alcohol_percentage" && (x < 0 || x > 100)) throw bad("That number doesn't look right.");
    if ((field === "latitude" || field === "longitude") && Math.abs(x) > (field === "latitude" ? 90 : 180)) throw bad("That number doesn't look right.");
    if (field === "country" && !(await byNum(ctx, "countries", x))) throw bad("Unknown country.");
    if (field === "type" && !(await byNum(ctx, kind === "place" ? "locationTypes" : "drinkSubtypes", x))) throw bad("Unknown type.");
    return x;
  }
  if (x !== null && typeof x !== "string") throw bad("That text doesn't look right.");
  const s = x?.trim() || null;
  if (field === "name" && !s) throw bad("It needs a name.");
  if (s && s.length > 200) throw bad("That text is too long.");
  if (s && field === "website" && !/^https?:\/\//i.test(s)) throw bad("Websites start with https://");
  if (s && field === "instagram" && !/^[\w.]+$/.test(s)) throw bad("That Instagram handle doesn't look right.");
  return s;
}

async function apply(ctx: MutationCtx, kind: Kind, num: number, changes: Doc<"edits">["changes"]) {
  const row = await find(ctx, kind, num);
  if (!row) return;
  const { opening, happy, ...fields } = Object.fromEntries(changes.map((c) => [c.field, c.to]));
  if (kind === "drink") {
    await ctx.db.patch("drinks", row._id as Id<"drinks">, await drinkFields(ctx, fields));
    return;
  }
  const id = row._id as Id<"locations">;
  await ctx.db.patch("locations", id, await locationFields(ctx, fields));
  for (const [table, hours] of [["openingHours", opening], ["happyHours", happy]] as const) {
    if (hours === undefined || !isHours(hours)) continue;
    for (const old of await ctx.db.query(table).withIndex("by_location", (q) => q.eq("locationId", id)).take(100)) await ctx.db.delete(table, old._id);
    await addHours(ctx, table, id, hours);
  }
}

const waitingBy = (ctx: QueryCtx, userId: Id<"users">) =>
  ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", userId).eq("status", "waiting").eq("added", false)).take(100);

// -------------------------------------------------------------- members

/** Save a form: live at once for an admin ("applied"), otherwise "waiting" for one. "same": nothing was changed. */
export const submit = mutation({
  args: { kind: editKind, num: v.number(), data: v.record(v.string(), editValue) },
  returns: v.union(v.literal("applied"), v.literal("waiting"), v.literal("same")),
  handler: async (ctx, { kind, num, data }) => {
    const me = await requireEditor(ctx);
    const now = await valuesOf(ctx, kind, num);
    const row = await find(ctx, kind, num);
    if (!now || !row) throw new ConvexError({ code: "NOT_FOUND", message: "Not found." });
    const changes: Doc<"edits">["changes"] = [];
    for (const field of Object.keys(now)) {
      if (!(field in data)) continue;
      const to = await clean(ctx, kind, field, data[field]);
      if (!same(now[field], to)) changes.push({ field, from: now[field], to });
    }
    if (me.isAdmin) {
      if (!changes.length) return "same";
      await apply(ctx, kind, num, changes);
      return "applied";
    }
    // The form opens with what you suggested before, so what it sends now replaces that.
    const waiting = await waitingBy(ctx, me._id);
    const before = waiting.find((e) => e.kind === kind && e.num === num);
    if (!changes.length) {
      if (before) await ctx.db.delete("edits", before._id);
      return "same";
    }
    if (before) {
      await ctx.db.patch("edits", before._id, { changes, at: Date.now() });
      return "waiting";
    }
    if (waiting.length >= MAX_WAITING) throw new ConvexError({ code: "TOO_MANY", message: "Too many suggestions waiting." });
    await ctx.db.insert("edits", { kind, num, added: false, userId: me._id, status: "waiting", changes, at: Date.now() });
    for (const admin of await ctx.db.query("users").withIndex("by_admin", (q) => q.eq("isAdmin", true)).take(20)) {
      await notify(ctx, { userId: admin._id, body: `@${me.username} suggested a change to ${row.name}.`, kind: "review", actor: me.username, place: row.name });
    }
    return "waiting";
  },
});

/** What you suggested for this place or drink and is still waiting, in the shape its page and form use. */
export const mine = query({
  args: { kind: editKind, num: v.number(), language: v.optional(v.string()) },
  handler: async (ctx, { kind, num, language }) => {
    const me = await getMember(ctx);
    if (!me) return null;
    const e = (await waitingBy(ctx, me._id)).find((x) => x.kind === kind && x.num === num);
    if (!e) return null;
    const out: Record<string, unknown> = {};
    for (const { field, to } of e.changes) {
      if (field === "country") {
        const c = await byNum(ctx, "countries", to as number | null);
        out.country = c ? { id: c.num, name: nameIn(c, language) } : null;
      } else if (field === "type" && kind === "place") {
        const ty = await byNum(ctx, "locationTypes", to as number | null);
        out.type = ty ? { id: ty.num, name: nameIn(ty, language) } : null;
      } else if (field === "type") {
        const sub = await byNum(ctx, "drinkSubtypes", to as number | null);
        const ty = sub ? await ctx.db.get("drinkTypes", sub.typeId) : null;
        out.type = ty ? { id: ty.num, name: nameIn(ty, language) } : null;
        out.subtype = sub ? { id: sub.num, name: nameIn(sub, language) } : null;
      } else out[field] = to;
    }
    return out;
  },
});

// --------------------------------------------------------------- admins

async function shown(ctx: QueryCtx, kind: Kind, field: string, x: Value, language?: string): Promise<Value> {
  if (typeof x !== "number") return x;
  if (field === "country") return nameIn(await byNum(ctx, "countries", x), language) || null;
  if (field === "type") return nameIn(await byNum(ctx, kind === "place" ? "locationTypes" : "drinkSubtypes", x), language) || null;
  return x;
}

const LIST = 100;
const waiting = (ctx: QueryCtx) => ctx.db.query("edits").withIndex("by_status", (q) => q.eq("status", "waiting")).take(LIST);

/** How many are waiting, for Settings. 0 for anyone but an admin. */
export const toReviewCount = query({
  args: {},
  returns: v.number(),
  handler: async (ctx) => ((await getMember(ctx))?.isAdmin ? (await waiting(ctx)).length : 0),
});

/** What's waiting, oldest first, with only what each one changes. `now`: it was changed by someone else since. */
export const toReview = query({
  args: { language: v.optional(v.string()) },
  handler: async (ctx, { language }) => {
    if (!(await getMember(ctx))?.isAdmin) return [];
    const out = [];
    for (const e of await waiting(ctx)) {
      const [row, now, user] = [await find(ctx, e.kind, e.num), await valuesOf(ctx, e.kind, e.num), await ctx.db.get("users", e.userId)];
      const changes = [];
      if (now) for (const c of e.changes) {
        changes.push({
          field: c.field,
          from: await shown(ctx, e.kind, c.field, c.from, language),
          to: await shown(ctx, e.kind, c.field, c.to, language),
          now: same(now[c.field], c.from) ? undefined : { value: await shown(ctx, e.kind, c.field, now[c.field], language) },
        });
      }
      const menu = [];
      for (const m of e.menu ?? []) {
        const d = await ctx.db.get("drinks", m.drinkId);
        if (d) menu.push({ num: d.num, name: d.name, gone: m.gone });
      }
      out.push({ id: e._id, at: e.at, kind: e.kind, num: e.num, added: e.added, name: row?.name ?? null, username: user?.username ?? null, user_id: e.userId, canStop: !!user && !user.isAdmin && !user.noEdits, created_at: iso(e.at), changes, ...(e.menu ? { menu } : {}) });
    }
    return out;
  },
});

async function waitingEdit(ctx: MutationCtx, id: Id<"edits">) {
  const e = await ctx.db.get("edits", id);
  // Another admin got there first, or it was taken back.
  if (!e || e.status !== "waiting") throw new ConvexError({ code: "GONE", message: "Already dealt with." });
  return e;
}

async function tell(ctx: MutationCtx, e: Doc<"edits">, ok: boolean, reason?: string) {
  const row = await find(ctx, e.kind, e.num);
  if (!row || e.added) return;
  // Someone who was stopped isn't told of it, so not of a refusal either.
  if (!ok && (await ctx.db.get("users", e.userId))?.noEdits) return;
  await notify(ctx, {
    userId: e.userId, kind: ok ? "edit_ok" : "edit_no", place: row.name, reason,
    body: ok ? `Your change to ${row.name} is live. Thanks!` : `Your change to ${row.name} wasn't kept.${reason ? ` ${reason}` : ""}`,
    ...(e.kind === "place" ? { placeNum: e.num } : { drinkNum: e.num }),
  });
}

/** Put it live. `at`: the version that was on screen, so nobody can swap it for something else while it's being read. */
export const approve = mutation({
  args: { id: v.id("edits"), at: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, at }) => {
    const me = await requireAdmin(ctx);
    const e = await waitingEdit(ctx, id);
    if (e.at !== at) throw new ConvexError({ code: "CHANGED", message: "Changed while you were reading." });
    await apply(ctx, e.kind, e.num, e.changes);
    await ctx.db.patch("edits", id, { status: "approved", reviewedBy: me._id });
    await tell(ctx, e, true);
    return null;
  },
});

export const refuse = mutation({
  args: { id: v.id("edits"), reason: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, { id, reason }) => {
    const me = await requireAdmin(ctx);
    const e = await waitingEdit(ctx, id);
    if (e.added) throw bad("Remove it instead.");
    const why = reason?.trim().slice(0, 200) || undefined;
    await ctx.db.patch("edits", id, { status: "refused", reviewedBy: me._id, reason: why });
    await tell(ctx, e, false, why);
    return null;
  },
});

/** Take out a place or drink a member added. Not once it's in someone's history: that would leave holes in their visits. */
export const removeAdded = mutation({
  args: { id: v.id("edits") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const me = await requireAdmin(ctx);
    const e = await waitingEdit(ctx, id);
    if (!e.added) throw bad("Only something newly added can be removed.");
    if (e.menu) { // only the drinks: the place itself stays
      await revertMenu(ctx, e);
      await ctx.db.patch("edits", id, { status: "refused", reviewedBy: me._id });
      return null;
    }
    const row = await find(ctx, e.kind, e.num);
    if (row && e.kind === "place") {
      const l = row._id as Id<"locations">;
      const used = (await ctx.db.query("visits").withIndex("by_location_time", (q) => q.eq("locationId", l)).first())
        ?? (await ctx.db.query("crawls").take(500)).find((c) => c.locationIds.includes(l));
      if (used) throw new ConvexError({ code: "IN_USE", message: "Already in use." });
      for (const table of ["openingHours", "happyHours", "favouriteLocations", "dislikedLocations", "beenLocations", "locationDrinks"] as const) {
        for (const r of await ctx.db.query(table).withIndex("by_location", (q: any) => q.eq("locationId", l)).take(1000)) await ctx.db.delete(table, r._id as any);
      }
      await ctx.db.delete("locations", l);
    } else if (row) {
      const d = row._id as Id<"drinks">;
      if (await ctx.db.query("visitDrinks").withIndex("by_drink_time", (q) => q.eq("drinkId", d)).first()) throw new ConvexError({ code: "IN_USE", message: "Already in use." });
      for (const table of ["favouriteDrinks", "dislikedDrinks", "locationDrinks"] as const) {
        for (const r of await ctx.db.query(table).withIndex("by_drink", (q: any) => q.eq("drinkId", d)).take(1000)) await ctx.db.delete(table, r._id as any);
      }
      await ctx.db.delete("drinks", d);
    }
    // Suggestions about something that's gone go with it.
    for (const other of await ctx.db.query("edits").withIndex("by_target", (q) => q.eq("kind", e.kind).eq("num", e.num)).take(200)) {
      if (other._id !== id) await ctx.db.delete("edits", other._id);
    }
    await ctx.db.patch("edits", id, { status: "refused", reviewedBy: me._id });
    return null;
  },
});

/** Stop someone adding and correcting places and drinks, or let them again. They aren't told. Drinks and visits aren't touched. */
export const setStopped = mutation({
  args: { user: v.id("users"), stopped: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { user, stopped }) => {
    await requireAdmin(ctx);
    const u = await ctx.db.get("users", user);
    if (!u) throw new ConvexError({ code: "NOT_FOUND", message: "Not found." });
    if (u.isAdmin && stopped) throw bad("An admin can't be stopped.");
    await ctx.db.patch("users", user, { noEdits: stopped || undefined });
    return null;
  },
});

export const stopped = query({
  args: {},
  returns: v.array(v.object({ user_id: v.id("users"), username: v.string(), f_name: v.string(), l_name: v.string() })),
  handler: async (ctx) => {
    if (!(await getMember(ctx))?.isAdmin) return [];
    const rows = await ctx.db.query("users").withIndex("by_no_edits", (q) => q.eq("noEdits", true)).take(200);
    return rows.map((u) => ({ user_id: u._id, username: u.username ?? "", f_name: u.firstName ?? "", l_name: u.lastName ?? "" }));
  },
});
