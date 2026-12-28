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
