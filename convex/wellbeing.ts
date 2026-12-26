/** How you felt the day after (api/wellbeing in the app). */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMember, requireMember } from "./lib/auth";
import { mustNum, nextNum } from "./lib/ids";

export const forDate = query({
  args: { date: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    const me = await getMember(ctx);
    if (!me || !args.date) return null;
    const w = await ctx.db.query("wellbeing").withIndex("by_user_date", (q) => q.eq("userId", me._id).eq("date", args.date!)).first();
    return w ? { id: w.num, state: w.state, comment: w.comment ?? null, date: w.date } : null;
  },
});

export const history = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMember(ctx);
    if (!me) return [];
    const rows = await ctx.db.query("wellbeing").withIndex("by_user_date", (q) => q.eq("userId", me._id)).take(2000);
    return rows.map((w) => ({ id: w.num, state: w.state, units: w.units ?? 0 })).sort((a, b) => a.units - b.units);
  },
});

export const insert = mutation({
  args: { date: v.string(), state: v.number(), units: v.optional(v.union(v.number(), v.null())), comment: v.optional(v.union(v.string(), v.null())), user_id: v.optional(v.any()) },
  handler: async (ctx, args) => {
    const me = await requireMember(ctx);
    const num = await nextNum(ctx, "wellbeing");
    await ctx.db.insert("wellbeing", { num, userId: me._id, date: args.date, state: args.state, units: args.units ?? undefined, comment: args.comment ?? undefined });
    return { id: num, date: args.date, state: args.state };
  },
});

export const update = mutation({
  args: { id: v.number(), state: v.optional(v.number()), comment: v.optional(v.union(v.string(), v.null())), units: v.optional(v.union(v.number(), v.null())), date: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const me = await requireMember(ctx);
    const w = await mustNum(ctx, "wellbeing", args.id);
    if (w.userId !== me._id) return null;
    await ctx.db.patch("wellbeing", w._id, {
      ...(args.state !== undefined ? { state: args.state } : {}),
      ...(args.comment !== undefined ? { comment: args.comment ?? undefined } : {}),
      ...(args.units !== undefined ? { units: args.units ?? undefined } : {}),
    });
    return { id: w.num, date: w.date };
  },
});

export const remove = mutation({
  args: { date: v.string() },
  handler: async (ctx, args) => {
    const me = await requireMember(ctx);
    const rows = await ctx.db.query("wellbeing").withIndex("by_user_date", (q) => q.eq("userId", me._id).eq("date", args.date)).take(10);
    for (const r of rows) await ctx.db.delete("wellbeing", r._id);
    return null;
  },
});
