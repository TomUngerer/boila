/** The bottle caps someone has. Everyone can see them; what each was for in detail stays between them and the admins. */
import { v } from "convex/values";
import { query } from "./_generated/server";
import { getMember } from "./lib/auth";
import { capFor, hasBoilaCap, INVITE_CAPS } from "./lib/caps";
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

/** Newest first. `invites`: the app can draw the ones for people who joined; copies from before 31/12/2026 can't, and don't ask. */
export const of = query({
  args: { user: v.id("users"), invites: v.optional(v.boolean()) },
  returns: v.array(v.object({ colour: capColour, what: capForValue })),
  handler: async (ctx, { user, invites }) => {
    if (!(await getMember(ctx))) return [];
    const rows = await ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", user).eq("status", "approved")).take(2000);
    const caps = rows.flatMap((e) => (e.cap ? [{ at: e.at, colour: e.cap, what: capFor(e) }] : []));
    if (invites) for (const guest of await ctx.db.query("users").withIndex("by_invited_by", (q) => q.eq("invitedBy", user)).take(200)) {
      for (let i = 0; i < INVITE_CAPS.n; i++) caps.push({ at: guest._creationTime, colour: INVITE_CAPS.colour, what: "invite" });
    }
    return caps.sort((a, b) => b.at - a.at).map(({ colour, what }) => ({ colour, what }));
  },
});
