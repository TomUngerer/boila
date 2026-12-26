import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/** Called by Convex Auth when someone signs up: an empty profile to fill in. */
export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.union(v.literal("emailPassword"), v.literal("emailMagicLink")),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", {});
  },
});
