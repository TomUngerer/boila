import type { WithoutSystemFields } from "convex/server";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/** Every notification is made here: it goes in the app's list, and to the reader's phones if they asked for that. */
export async function notify(ctx: MutationCtx, row: WithoutSystemFields<Doc<"notifications">>) {
  const id = await ctx.db.insert("notifications", row);
  const phone = await ctx.db.query("pushDevices").withIndex("by_user", (q) => q.eq("userId", row.userId)).first();
  if (phone) await ctx.scheduler.runAfter(0, internal.pushSend.send, { id });
}

/** The same one to every admin. */
export async function notifyAdmins(ctx: MutationCtx, row: Omit<WithoutSystemFields<Doc<"notifications">>, "userId">) {
  for (const admin of await ctx.db.query("users").withIndex("by_admin", (q) => q.eq("isAdmin", true)).take(20)) await notify(ctx, { ...row, userId: admin._id });
}

/** An editor changed or added something, already live: the admins hear of it, to look it over. Nobody else's additions are announced. */
export async function tellLive(ctx: MutationCtx, me: Doc<"users">, what: { kind: "place" | "drink"; num: number; name: string; added?: boolean }) {
  if (me.isAdmin || me.editor !== "yes") return;
  await notifyAdmins(ctx, {
    kind: what.added ? "live_add" : "live_edit", actor: me.username, place: what.name, ...(what.kind === "place" ? { placeNum: what.num } : { drinkNum: what.num }),
    body: `@${me.username} ${what.added ? "added" : "changed"} ${what.name}.`,
  });
}
