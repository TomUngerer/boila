/** Pub crawls (api/crawls in the app). */
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { getMember, requireMember } from "./lib/auth";
import { iso, manyByNum, mustNum, nextNum } from "./lib/ids";

async function crawlShape(ctx: QueryCtx, c: Doc<"crawls">, withUser: boolean) {
  const locs = [];
  for (const id of c.locationIds) {
    const l = await ctx.db.get("locations", id);
    if (l) locs.push(l.num);
  }
  const creator = withUser && c.creatorId ? await ctx.db.get("users", c.creatorId) : null;
  return {
    id: c.num,
    title: c.title,
    excerpt: c.excerpt ?? "",
    description: c.description ?? "",
    image: c.image ? (c.image.startsWith("http") ? c.image : await ctx.storage.getUrl(c.image as Id<"_storage">)) : null,
    is_featured: c.isFeatured,
    created_at: iso(c._creationTime),
    creator_id: c.creatorId ?? null,
    location_ids: locs,
    ...(withUser ? { user: creator ? { user_id: creator._id, username: creator.username ?? "" } : null } : {}),
  };
}

export const crawl = query({
  args: { id: v.union(v.number(), v.null()) },
  handler: async (ctx, args) => {
    if (args.id === null || !(await getMember(ctx))) return null;
    const c = await ctx.db.query("crawls").withIndex("by_num", (q) => q.eq("num", args.id!)).unique();
    return c ? await crawlShape(ctx, c, true) : null;
  },
});

/**
 * One list query for every crawl list in the app: all (optionally without
 * mine), by creator, by ids, or featured; newest first, `offset`/`limit`
 * for the infinite lists.
 */
export const crawlList = query({
  args: {
    filter: v.union(
      v.object({ kind: v.literal("all"), includesMe: v.boolean() }),
      v.object({ kind: v.literal("byUser"), userId: v.union(v.id("users"), v.null()) }),
      v.object({ kind: v.literal("byIds"), ids: v.array(v.number()) }),
      v.object({ kind: v.literal("featured") }),
    ),
    offset: v.optional(v.number()),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    const me = await getMember(ctx);
    if (!me) return [];
    const f = args.filter;
    let rows: Doc<"crawls">[];
    if (f.kind === "byUser") {
      rows = f.userId ? await ctx.db.query("crawls").withIndex("by_creator", (q) => q.eq("creatorId", f.userId!)).order("desc").take(1000) : [];
    } else if (f.kind === "featured") {
      rows = await ctx.db.query("crawls").withIndex("by_featured", (q) => q.eq("isFeatured", true)).order("desc").take(1000);
    } else if (f.kind === "byIds") {
      rows = (await manyByNum(ctx, "crawls", f.ids)).sort((a, b) => b._creationTime - a._creationTime);
    } else {
      rows = await ctx.db.query("crawls").order("desc").take(1000);
      if (!f.includesMe && me) rows = rows.filter((c) => c.creatorId !== me._id);
    }
    const offset = args.offset ?? 0;
    const page = rows.slice(offset, offset + args.limit);
    const crawls = [];
    for (const c of page) crawls.push(await crawlShape(ctx, c, f.kind === "all"));
    const to = offset + args.limit;
    return { crawls, nextCursor: to < rows.length ? to : null, totalCount: rows.length };
  },
});

const crawlInput = {
  title: v.optional(v.string()),
  excerpt: v.optional(v.union(v.string(), v.null())),
  description: v.optional(v.union(v.string(), v.null())),
  image: v.optional(v.union(v.string(), v.null())),
  location_ids: v.optional(v.array(v.number())),
  creator_id: v.optional(v.any()),
  is_featured: v.optional(v.boolean()),
};

export const insertCrawl = mutation({
  args: crawlInput,
  handler: async (ctx, args) => {
    const me = await requireMember(ctx);
    const title = args.title?.trim();
    if (!title) throw new ConvexError({ code: "TITLE", message: "Give the crawl a title." });
    const locs = await manyByNum(ctx, "locations", args.location_ids ?? []);
    const num = await nextNum(ctx, "crawls");
    const id = await ctx.db.insert("crawls", {
      num,
      creatorId: me._id,
      title,
      excerpt: args.excerpt ?? undefined,
      description: args.description ?? undefined,
      image: args.image ?? undefined,
      isFeatured: me.isAdmin ? !!args.is_featured : false,
      locationIds: locs.map((l) => l._id),
    });
    return await crawlShape(ctx, (await ctx.db.get("crawls", id))!, false);
  },
});

export const updateCrawl = mutation({
  args: { id: v.number(), ...crawlInput },
  handler: async (ctx, args) => {
    const me = await requireMember(ctx);
    const c = await mustNum(ctx, "crawls", args.id);
    if (c.creatorId !== me._id && !me.isAdmin) throw new ConvexError({ code: "NOT_YOURS", message: "Only its creator can edit this crawl." });
    const patch: Partial<Doc<"crawls">> = {};
    if (args.title !== undefined) patch.title = args.title.trim();
    if (args.excerpt !== undefined) patch.excerpt = args.excerpt ?? undefined;
    if (args.description !== undefined) patch.description = args.description ?? undefined;
    // The edit screen sends back the URL it showed; only a new upload (a storage id) changes it.
    if (args.image !== undefined && !(args.image ?? "").startsWith("http")) patch.image = args.image ?? undefined;
    if (args.location_ids !== undefined) patch.locationIds = (await manyByNum(ctx, "locations", args.location_ids)).map((l) => l._id);
    if (args.is_featured !== undefined && me.isAdmin) patch.isFeatured = args.is_featured;
    await ctx.db.patch("crawls", c._id, patch);
    return null;
  },
});

export const deleteCrawl = mutation({
  args: { id: v.number() },
  handler: async (ctx, args) => {
    const me = await requireMember(ctx);
    const c = await mustNum(ctx, "crawls", args.id);
    if (c.creatorId !== me._id && !me.isAdmin) throw new ConvexError({ code: "NOT_YOURS", message: "Only its creator can delete this crawl." });
    const favs = await ctx.db.query("favouriteCrawls").withIndex("by_crawl", (q) => q.eq("crawlId", c._id)).take(1000);
    for (const f of favs) await ctx.db.delete("favouriteCrawls", f._id);
    await ctx.db.delete("crawls", c._id);
    return null;
  },
});
