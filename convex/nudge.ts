/** "All logged?" on your phone, when a night out has gone quiet: that's when drinks get forgotten. Only to your phone, never in the app's list. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { atPlace } from "./lib/at";
import { parisHour } from "./lib/paris";

const AFTER_MS = 90 * 60_000;
const PER_NIGHT = 2;
/** One drink may be all there was: from two, it's a night out. */
const FROM_DRINKS = 2;
const evening = (t: number) => { const h = parisHour(t); return h >= 18 || h < 4; };
const nightOf = (me: Doc<"users">, now: number) => (me.nudged && me.nudged.until > now ? me.nudged : null);

/** A drink was logged: look again an hour and a half after it. Not for one added later, nor with no phone to tell. */
export async function armNudge(ctx: MutationCtx, me: Doc<"users">, timestamp: number) {
  const now = Date.now(), at = timestamp + AFTER_MS;
  if (me.nightNudge === false || at <= now || !evening(at) || (nightOf(me, now)?.n ?? 0) >= PER_NIGHT) return;
  if (!(await ctx.db.query("pushDevices").withIndex("by_user", (q) => q.eq("userId", me._id)).first())) return;
  await ctx.scheduler.runAt(at, internal.nudge.check, { userId: me._id });
}

/** Sends it if nothing was logged since. Ignored once, it stays quiet until another drink is logged. `now`: for trying it out. */
export const check = internalMutation({
  args: { userId: v.id("users"), now: v.optional(v.number()) },
  returns: v.string(),
  handler: async (ctx, { userId, now = Date.now() }) => {
    const me = await ctx.db.get("users", userId);
    if (!me || me.nightNudge === false) return "off";
    if (!evening(now)) return "not the evening";
    const before = nightOf(me, now);
    if (before && before.n >= PER_NIGHT) return "enough for tonight";
    const visit = await ctx.db.query("visits").withIndex("by_user_time", (q) => q.eq("userId", userId)).order("desc").first();
    if (!visit || visit.expires <= now) return "not out";
    const place = await ctx.db.get("locations", visit.locationId);
    if (!place || place.special === "home") return "at home";
    const drinks = await ctx.db.query("visitDrinks").withIndex("by_user_time", (q) => q.eq("userId", userId).gt("timestamp", visit.expires - 24 * 3600_000)).order("desc").take(FROM_DRINKS);
    if (drinks.length < FROM_DRINKS) return "too few drinks";
    const last = drinks[0].timestamp;
    if (last > now - AFTER_MS + 60_000) return "logged since"; // that drink has its own check coming
    if (before && before.at >= last) return "already asked";
    // Just arrived somewhere else: give them the same time there.
    if (visit.timestamp > now - AFTER_MS + 60_000) {
      await ctx.scheduler.runAt(visit.timestamp + AFTER_MS, internal.nudge.check, { userId });
      return "just arrived";
    }
    await ctx.db.patch("users", userId, { nudged: { until: visit.expires, at: now, n: (before?.n ?? 0) + 1 } });
    await ctx.scheduler.runAfter(0, internal.pushSend.nudge, { userId, ...(visit.isPrivate || place.special ? {} : { place: place.name }) });
    return "sent";
  },
});

export const toSend = internalQuery({
  args: { userId: v.id("users"), place: v.optional(v.string()) },
  handler: async (ctx, { userId, place }) => {
    const me = await ctx.db.get("users", userId);
    if (!me) return null;
    const fr = me.language === "fr" || me.language === "mrs";
    const at = place ? ` ${atPlace(place, fr)}` : "";
    const phones = await ctx.db.query("pushDevices").withIndex("by_user", (q) => q.eq("userId", userId)).take(10);
    return {
      phones: phones.map((p) => ({ id: p._id, endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } })),
      payload: JSON.stringify({ body: fr ? `Ta soirée${at} : tout est noté ? Pense à l'eau aussi.` : `Your night${at}: all logged? Have some water too.`, url: "/", tag: "nudge" }),
    };
  },
});
