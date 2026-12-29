import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

/** A signed-in user who finished sign-up, so `username` is set. */
export type Member = Doc<"users"> & { username: string };

export async function getMember(ctx: QueryCtx): Promise<Member | null> {
  const userId = await getAuthUserId(ctx);
  const user = userId === null ? null : await ctx.db.get("users", userId);
  return user?.username === undefined ? null : (user as Member);
}

export async function requireMember(ctx: QueryCtx): Promise<Member> {
  const userId = await getAuthUserId(ctx);
  const user = userId === null ? null : await ctx.db.get("users", userId);
  if (user === null) throw new ConvexError({ code: "NOT_SIGNED_IN", message: "Sign in first." });
  if (user.username === undefined) {
    throw new ConvexError({ code: "NOT_ONBOARDED", message: "Finish setting up your profile first." });
  }
  return user as Member;
}

/** Changing what everyone shares (a drink, a place, its hours): admins only. Anyone signed in can add to it. */
export async function requireAdmin(ctx: QueryCtx): Promise<Member> {
  const me = await requireMember(ctx);
  if (!me.isAdmin) throw new ConvexError({ code: "NOT_ADMIN", message: "Only admins can change this." });
  return me;
}

/** Adding to or correcting what everyone shares. The app hides all of it from someone who's been stopped, so only an old page gets here. */
export async function requireEditor(ctx: QueryCtx): Promise<Member> {
  const me = await requireMember(ctx);
  if (me.noEdits && !me.isAdmin) throw new ConvexError({ code: "NO_EDITS", message: "Couldn't save this." });
  return me;
}
