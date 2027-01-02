"use node";
import { v } from "convex/values";
import { sendNotification } from "web-push";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, internalAction, type ActionCtx } from "./_generated/server";

type Phone = { id: Id<"pushDevices">; endpoint: string; keys: { p256dh: string; auth: string } };

/** To each of their phones, and drops the phones that are gone. `hours`: no use after that. */
async function deliver(ctx: ActionCtx, phones: Phone[], payload: string, hours: number, urgency: "high" | "normal") {
  const publicKey = env.VAPID_PUBLIC_KEY, privateKey = env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return;
  const gone: Id<"pushDevices">[] = [];
  await Promise.all(phones.map(async (p) => {
    try {
      await sendNotification({ endpoint: p.endpoint, keys: p.keys }, payload, {
        vapidDetails: { subject: "https://boila.app", publicKey, privateKey }, TTL: hours * 3600, urgency, timeout: 10_000,
      });
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) gone.push(p.id);
      else console.error("Notification not sent", new URL(p.endpoint).host, status ?? (e as Error).message);
    }
  }));
  if (gone.length) await ctx.runMutation(internal.push.forget, { ids: gone });
}

/** One notification, to its reader. */
export const send = internalAction({
  args: { id: v.id("notifications") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const what = await ctx.runQuery(internal.push.toSend, { id });
    if (what) await deliver(ctx, what.phones, what.payload, what.tonight ? 4 : 24, what.tonight ? "high" : "normal");
    return null;
  },
});

/** "All logged?" (nudge.ts). */
export const nudge = internalAction({
  args: { userId: v.id("users"), place: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const what = await ctx.runQuery(internal.nudge.toSend, args);
    if (what) await deliver(ctx, what.phones, what.payload, 1, "high");
    return null;
  },
});
