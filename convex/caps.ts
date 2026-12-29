/** The bottle caps someone has. Everyone can see them; what each was for in detail stays between them and the admins. */
import { v } from "convex/values";
import { query } from "./_generated/server";
import { getMember } from "./lib/auth";
import { capFor } from "./lib/caps";
import { capColour, capFor as capForValue } from "./schema";

/** Newest first. */
export const of = query({
  args: { user: v.id("users") },
  returns: v.array(v.object({ colour: capColour, what: capForValue })),
  handler: async (ctx, { user }) => {
    if (!(await getMember(ctx))) return [];
    const rows = await ctx.db.query("edits").withIndex("by_user", (q) => q.eq("userId", user).eq("status", "approved")).take(2000);
    return rows.sort((a, b) => b.at - a.at).flatMap((e) => (e.cap ? [{ colour: e.cap, what: capFor(e) }] : []));
  },
});
