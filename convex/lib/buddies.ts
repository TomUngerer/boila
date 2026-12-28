import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getMember } from "./auth";

/** A row in `friends` is one person's yes. Buddies: both said it. */
const saidYes = async (ctx: QueryCtx, who: Id<"users">, to: Id<"users">) =>
  !!(await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", who).eq("friendId", to)).first());
export const areBuddies = async (ctx: QueryCtx, a: Id<"users">, b: Id<"users">) => (await saidYes(ctx, a, b)) && (await saidYes(ctx, b, a));

/**
 * What the signed-in person may see. A visit says where someone is, what they drink and with whom: only for them, for
 * their buddies, and for whoever was there with them. A hidden one is theirs alone. Signed out: nothing.
 * Every query that returns visits, or anything made from them, goes through here.
 */
export async function viewer(ctx: QueryCtx) {
  const me = await getMember(ctx);
  const known = new Map<Id<"users">, Promise<boolean>>();
  const knows = (id: Id<"users">) => {
    if (!me) return Promise.resolve(false);
    if (!known.has(id)) known.set(id, areBuddies(ctx, me._id, id));
    return known.get(id)!;
  };
  const sees = async (visit: Doc<"visits">) =>
    !!me && (visit.userId === me._id || (!visit.isPrivate && (visit.attendeeIds.includes(me._id) || (await knows(visit.userId)))));
  return { me, knows, sees };
}
