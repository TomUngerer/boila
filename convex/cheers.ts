/**
 * Raising a glass to a buddy, like Facebook's pokes. One at a time: the next one waits until they've cheersed back, or a day
 * has gone by. One row per direction, with when it last happened.
 */
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { getMember, requireMember } from "./lib/auth";
import { areBuddies } from "./lib/buddies";
import { notify } from "./lib/notify";

const DAY = 24 * 60 * 60 * 1000;
const last = (ctx: QueryCtx, userId: Id<"users">, friendId: Id<"users">) =>
  ctx.db.query("cheers").withIndex("by_user", (q) => q.eq("userId", userId).eq("friendId", friendId)).unique();

/** "ready": you can. "back": they did, and are waiting for yours. "sent": you did, and it's their turn. */
async function between(ctx: QueryCtx, me: Id<"users">, them: Id<"users">, now: number) {
  const mine = await last(ctx, me, them), theirs = await last(ctx, them, me);
  if (theirs && (!mine || theirs.at > mine.at)) return { state: "back" as const, mine };
  return { state: mine && now - mine.at < DAY ? "sent" as const : "ready" as const, mine };
}

export const state = query({
  args: { friendId: v.id("users"), now: v.number() },
  returns: v.union(v.literal("ready"), v.literal("back"), v.literal("sent")),
  handler: async (ctx, { friendId, now }) => {
    const me = await getMember(ctx);
    return me ? (await between(ctx, me._id, friendId, now)).state : "ready";
  },
});

export const send = mutation({
  args: { friendId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, { friendId }) => {
    const me = await requireMember(ctx);
    if (me._id === friendId || !(await areBuddies(ctx, me._id, friendId))) throw new ConvexError({ code: "NOT_BUDDIES", message: "You can only cheers your buddies." });
    const now = Date.now();
    const { state: turn, mine } = await between(ctx, me._id, friendId, now);
    if (turn === "sent") return null; // tapped twice, or on another phone
    if (mine) await ctx.db.patch("cheers", mine._id, { at: now });
    else await ctx.db.insert("cheers", { userId: me._id, friendId, at: now });
    await notify(ctx, { userId: friendId, body: `@${me.username} ${turn === "back" ? "says cheers back!" : "says cheers!"}`, kind: turn === "back" ? "cheers_back" : "cheers", actor: me.username });
    return null;
  },
});
