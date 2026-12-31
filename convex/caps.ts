/** The bottle caps someone has. Everyone can see them; what each was for in detail stays between them and the admins. */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { getMember } from "./lib/auth";
import { viewer } from "./lib/buddies";
import { capFor, hasBoilaCap, INVITE_CAPS, VISIT_CAP } from "./lib/caps";
import { capColour, capFor as capForValue } from "./schema";

/** The Boilà cap: an editor's, and an admin's. Not while they're stopped. */
export const isEditor = query({
  args: { user: v.id("users") },
  returns: v.boolean(),
  handler: async (ctx, { user }) => {
    const u = (await getMember(ctx)) ? await ctx.db.get("users", user) : null;
    return !!u && hasBoilaCap(u);
  },
});

/**
 * Newest first. `invites`, `visits`: the app can draw the ones for people who joined, and for a first time in a bar; older
 * copies can't, and don't ask. Those for bars only go to whoever may see the visits.
 */
export const of = query({
  args: { user: v.id("users"), invites: v.optional(v.boolean()), visits: v.optional(v.boolean()) },
  returns: v.array(v.object({ colour: capColour, what: capForValue })),
  handler: async (ctx, { user, invites, visits }) => {
    if (!(await getMember(ctx))) return [];
    const rows = await ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", user).eq("status", "approved")).take(2000);
    const caps = rows.flatMap((e) => (e.cap ? [{ at: e.at, colour: e.cap, what: capFor(e) }] : []));
    if (invites) for (const guest of await ctx.db.query("users").withIndex("by_invited_by", (q) => q.eq("invitedBy", user)).take(200)) {
      for (let i = 0; i < INVITE_CAPS.n; i++) caps.push({ at: guest._creationTime, colour: INVITE_CAPS.colour, what: "invite" });
    }
    if (visits) {
      const who = await viewer(ctx), first = new Map<Id<"locations">, number>();
      for (const x of await ctx.db.query("visits").withIndex("by_user_time", (q) => q.eq("userId", user)).order("desc").take(2000)) if (await who.sees(x)) first.set(x.locationId, x.timestamp);
      for (const [id, at] of first) if (!(await ctx.db.get("locations", id))?.special) caps.push({ at, colour: VISIT_CAP, what: "visit" });
    }
    return caps.sort((a, b) => b.at - a.at).map(({ colour, what }) => ({ colour, what }));
  },
});
