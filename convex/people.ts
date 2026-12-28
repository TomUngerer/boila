/**
 * Profiles, follows ("friends"), friend groups and notifications:
 * api/me, api/users, api/friends and api/groups in the app.
 */
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { getMember, requireMember } from "./lib/auth";
import { notify } from "./lib/notify";
import { byNum, iso, mustNum, nextNum } from "./lib/ids";
import { gender, language } from "./schema";

async function imageUrl(ctx: QueryCtx, u: Doc<"users">) {
  if (u.imageId) return (await ctx.storage.getUrl(u.imageId)) ?? null;
  return null;
}

/** useMe. `needsProfile` while sign-up hasn't been finished. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const id = await getAuthUserId(ctx);
    if (id === null) return null;
    const u = await ctx.db.get("users", id);
    if (!u) return null;
    return {
      user_id: u._id,
      email: u.email ?? null,
      username: u.username ?? null,
      f_name: u.firstName ?? "",
      l_name: u.lastName ?? "",
      created_at: iso(u._creationTime),
      image: u.imageId ?? null,
      avatar: await imageUrl(ctx, u),
      gender: u.gender ?? null,
      height: u.height ?? null,
      weight: u.weight ?? null,
      dob: u.dob ?? null,
      language: u.language ?? "en",
      city: u.city ?? "mrs",
      needsProfile: u.username === undefined,
      isAdmin: !!u.isAdmin,
      nearbyAlerts: u.nearbyAlerts !== false,
    };
  },
});

const USERNAME = /^[a-z0-9_.]{3,20}$/;

/** Profile fields the app writes (sign-up and Settings), snake_case as in Supabase. */
const profileInput = {
  username: v.optional(v.string()),
  f_name: v.optional(v.string()),
  l_name: v.optional(v.string()),
  dob: v.optional(v.union(v.string(), v.null())),
  gender: v.optional(v.union(gender, v.null())),
  height: v.optional(v.union(v.number(), v.null())),
  weight: v.optional(v.union(v.number(), v.null())),
  language: v.optional(language),
  city: v.optional(v.string()),
  nearby_alerts: v.optional(v.boolean()),
  image: v.optional(v.union(v.id("_storage"), v.null())),
  email: v.optional(v.string()),
};

export const updateMe = mutation({
  args: { updates: v.object(profileInput) },
  handler: async (ctx, { updates: a }) => {
    const id = await getAuthUserId(ctx);
    if (id === null) throw new ConvexError({ code: "NOT_SIGNED_IN", message: "Sign in first." });
    const u = (await ctx.db.get("users", id))!;
    const patch: Partial<Doc<"users">> = {};
    if (a.username !== undefined) {
      const username = a.username.trim().toLowerCase();
      if (!USERNAME.test(username)) {
        throw new ConvexError({ code: "USERNAME", message: "Usernames are 3–20 letters, numbers, dots or underscores." });
      }
      const taken = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username)).first();
      if (taken && taken._id !== id) throw new ConvexError({ code: "USERNAME_TAKEN", message: "That username is taken." });
      patch.username = username;
      if (u.userNumber === undefined) patch.userNumber = await nextUserNumber(ctx);
      if (u.username === undefined) await buddyWithFounder(ctx, id, username);
    }
    if (a.f_name !== undefined) patch.firstName = a.f_name.trim();
    if (a.l_name !== undefined) patch.lastName = a.l_name.trim();
    if (a.dob !== undefined) patch.dob = a.dob ?? undefined;
    if (a.gender !== undefined) patch.gender = a.gender ?? undefined;
    if (a.height !== undefined) patch.height = a.height ?? undefined;
    if (a.weight !== undefined) patch.weight = a.weight ?? undefined;
    if (a.language !== undefined) patch.language = a.language;
    if (a.city !== undefined) patch.city = a.city;
    if (a.nearby_alerts !== undefined) {
      patch.nearbyAlerts = a.nearby_alerts;
      if (!a.nearby_alerts) patch.lastPos = undefined; // off: forget where they were
    }
    if (a.email !== undefined && u.email === undefined) patch.email = a.email.trim().toLowerCase();
    if (a.image !== undefined) {
      if (u.imageId && u.imageId !== a.image) await ctx.storage.delete(u.imageId);
      patch.imageId = a.image ?? undefined;
    }
    await ctx.db.patch("users", id, patch);
    return null;
  },
});

/**
 * Where the app is now, for "a buddy is drinking near you". Rounded to ~100 m and only
 * the latest is kept; nothing is stored when signed out or with the alerts off.
 */
export const reportPosition = mutation({
  args: { lat: v.number(), lng: v.number() },
  handler: async (ctx, { lat, lng }) => {
    const self = await getMember(ctx);
    if (!self || self.nearbyAlerts === false) return null;
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
    const pos = { lat: Math.round(lat * 1000) / 1000, lng: Math.round(lng * 1000) / 1000, at: Date.now() };
    const was = self.lastPos;
    // Same spot within 5 minutes: no write.
    if (was && was.lat === pos.lat && was.lng === pos.lng && pos.at - was.at < 5 * 60_000) return null;
    await ctx.db.patch("users", self._id, { lastPos: pos });
    return null;
  },
});

/**
 * Like Tom on MySpace: everyone who signs up starts out buddies with the founder,
 * both ways.
 */
const FOUNDER = "boilatom";
async function buddyWithFounder(ctx: MutationCtx, id: Id<"users">, username: string) {
  if (username === FOUNDER) return;
  const founder = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", FOUNDER)).first();
  if (!founder) return;
  for (const [a, b] of [[id, founder._id], [founder._id, id]] as const) {
    const has = await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", a).eq("friendId", b)).first();
    if (!has) await ctx.db.insert("friends", { userId: a, friendId: b });
  }
  await notify(ctx, { userId: founder._id, body: `@${username} just joined and you're buddies.`, kind: "follow", actor: username });
}

/**
 * Staff changes to an account, from the CLI only: admin on/off (edit drinks, places,
 * featured crawls), a new username, a new name.
 * `npx convex run people:setAccount '{"username":"…","isAdmin":true,"newUsername":"…","f_name":"…","l_name":"…"}'`
 */
export const setAccount = internalMutation({
  args: { username: v.string(), isAdmin: v.optional(v.boolean()), newUsername: v.optional(v.string()), f_name: v.optional(v.string()), l_name: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const u = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", a.username.trim().toLowerCase())).first();
    if (!u) throw new ConvexError({ code: "NOT_FOUND", message: `No user @${a.username}.` });
    const patch: Partial<Doc<"users">> = {};
    if (a.isAdmin !== undefined) patch.isAdmin = a.isAdmin;
    if (a.newUsername !== undefined) {
      const name = a.newUsername.trim().toLowerCase();
      if (!USERNAME.test(name)) throw new ConvexError({ code: "USERNAME", message: "Usernames are 3–20 letters, numbers, dots or underscores." });
      const taken = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", name)).first();
      if (taken && taken._id !== u._id) throw new ConvexError({ code: "USERNAME_TAKEN", message: "That username is taken." });
      patch.username = name;
    }
    if (a.f_name !== undefined) patch.firstName = a.f_name.trim();
    if (a.l_name !== undefined) patch.lastName = a.l_name.trim();
    await ctx.db.patch("users", u._id, patch);
    const out = (await ctx.db.get("users", u._id))!;
    return { username: out.username, f_name: out.firstName, l_name: out.lastName, isAdmin: !!out.isAdmin };
  },
});

async function nextUserNumber(ctx: QueryCtx) {
  const last = await ctx.db.query("users").order("desc").take(200);
  return Math.max(0, ...last.map((x) => x.userNumber ?? 0)) + 1;
}

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const id = await getAuthUserId(ctx);
    if (id === null) throw new ConvexError({ code: "NOT_SIGNED_IN", message: "Sign in first." });
    return await ctx.storage.generateUploadUrl();
  },
});

export const isAdmin = query({
  args: {},
  handler: async (ctx) => !!(await getMember(ctx))?.isAdmin,
});

/** useAvatar: photo URL, or initials as a placeholder. */
export const avatar = query({
  args: { userId: v.union(v.id("users"), v.null()) },
  handler: async (ctx, args) => {
    if (!args.userId) return null;
    const u = await ctx.db.get("users", args.userId);
    if (!u) return null;
    return { avatar: await imageUrl(ctx, u), placeholder: `${u.firstName?.[0] ?? ""}${u.lastName?.[0] ?? ""}` };
  },
});

export const user = query({
  args: { username: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    if (!args.username) return null;
    const u = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", args.username!.toLowerCase())).first();
    if (!u) return null;
    return { user_id: u._id, username: u.username!, f_name: u.firstName ?? "", l_name: u.lastName ?? "", created_at: iso(u._creationTime) };
  },
});

export const userList = query({
  args: {},
  handler: async (ctx) => {
    await getMember(ctx);
    const rows = await ctx.db.query("users").take(2000);
    return rows
      .filter((u) => u.username !== undefined)
      .map((u) => ({ user_id: u._id, f_name: u.firstName ?? "", l_name: u.lastName ?? "", username: u.username! }));
  },
});

/** Sign-up checks: is this username taken? (Never lists everyone's emails.) */
export const usernameTaken = query({
  args: { username: v.string() },
  handler: async (ctx, args) =>
    (await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", args.username.trim().toLowerCase())).first()) !== null,
});

// ------------------------------------------------------------- follows

async function mini(ctx: QueryCtx, id: Id<"users">) {
  const u = await ctx.db.get("users", id);
  return { user_id: id, username: u?.username ?? "", f_name: u?.firstName ?? "", l_name: u?.lastName ?? "" };
}

/** useUserRelationships: "friends" = who they follow; "followers" = who follows them. */
export const relationships = query({
  args: { userId: v.union(v.id("users"), v.null()), type: v.union(v.literal("friends"), v.literal("followers")) },
  handler: async (ctx, args) => {
    if (!args.userId) return [];
    const rows =
      args.type === "friends"
        ? await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", args.userId!)).take(1000)
        : await ctx.db.query("friends").withIndex("by_friend", (q) => q.eq("friendId", args.userId!)).take(1000);
    const out = [];
    for (const r of rows) {
      const other = args.type === "friends" ? r.friendId : r.userId;
      out.push({ id: r._id, created_at: iso(r._creationTime), user_id: other, user: await mini(ctx, other) });
    }
    return out;
  },
});

export const follow = mutation({
  args: { friendId: v.id("users") },
  handler: async (ctx, args) => {
    const self = await requireMember(ctx);
    if (self._id === args.friendId) return null;
    const existing = await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", self._id).eq("friendId", args.friendId)).first();
    if (!existing) {
      await ctx.db.insert("friends", { userId: self._id, friendId: args.friendId });
      await notify(ctx, { userId: args.friendId, body: `@${self.username} buddied up with you.`, kind: "follow", actor: self.username });
    }
    return null;
  },
});

export const unfollow = mutation({
  args: { friendId: v.id("users") },
  handler: async (ctx, args) => {
    const self = await requireMember(ctx);
    const rows = await ctx.db.query("friends").withIndex("by_user", (q) => q.eq("userId", self._id).eq("friendId", args.friendId)).take(10);
    for (const r of rows) await ctx.db.delete("friends", r._id);
    return null;
  },
});

// -------------------------------------------------------- friend groups

const groupShape = (g: Doc<"friendGroups">) => ({
  id: g.num,
  created_at: iso(g._creationTime),
  user_id: g.userId,
  friend_ids: g.friendIds as string[],
  title: g.title,
});

export const groupsByUser = query({
  args: { userId: v.union(v.id("users"), v.null()) },
  handler: async (ctx, args) => {
    const self = await getMember(ctx);
    if (!args.userId || !self || self._id !== args.userId) return [];
    const rows = await ctx.db.query("friendGroups").withIndex("by_user", (q) => q.eq("userId", args.userId!)).take(200);
    return rows.map(groupShape);
  },
});

export const group = query({
  args: { id: v.union(v.number(), v.null()) },
  handler: async (ctx, args) => {
    const self = await getMember(ctx);
    const g = await byNum(ctx, "friendGroups", args.id);
    return g && self && g.userId === self._id ? groupShape(g) : null;
  },
});

export const insertGroup = mutation({
  args: { title: v.string(), friend_ids: v.array(v.id("users")) },
  handler: async (ctx, args) => {
    const self = await requireMember(ctx);
    const title = args.title.trim();
    if (!title) throw new ConvexError({ code: "TITLE", message: "Give the group a name." });
    const num = await nextNum(ctx, "friendGroups");
    await ctx.db.insert("friendGroups", { num, userId: self._id, title, friendIds: args.friend_ids });
    return [{ id: num }];
  },
});

export const updateGroup = mutation({
  args: { id: v.number(), title: v.optional(v.string()), friend_ids: v.optional(v.array(v.id("users"))) },
  handler: async (ctx, args) => {
    const self = await requireMember(ctx);
    const g = await mustNum(ctx, "friendGroups", args.id);
    if (g.userId !== self._id) throw new ConvexError({ code: "NOT_YOURS", message: "That group isn't yours." });
    await ctx.db.patch("friendGroups", g._id, {
      ...(args.title !== undefined ? { title: args.title.trim() } : {}),
      ...(args.friend_ids !== undefined ? { friendIds: args.friend_ids } : {}),
    });
    return null;
  },
});

export const deleteGroup = mutation({
  args: { id: v.number() },
  handler: async (ctx, args) => {
    const self = await requireMember(ctx);
    const g = await mustNum(ctx, "friendGroups", args.id);
    if (g.userId === self._id) await ctx.db.delete("friendGroups", g._id);
    return null;
  },
});

// -------------------------------------------------------- notifications

export const notifications = query({
  args: {},
  handler: async (ctx) => {
    const self = await getMember(ctx);
    if (!self) return [];
    const rows = await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", self._id)).order("desc").take(100);
    return rows.filter((n) => n.deletedAt === undefined).map((n) => ({ id: n._id, body: n.body, kind: n.kind ?? null, actor: n.actor ?? null, place: n.place ?? null, place_id: n.placeNum ?? null, drink: n.drink ?? null, drink_id: n.drinkNum ?? null, reason: n.reason ?? null, metres: n.metres ?? null, created_at: iso(n._creationTime), read: n.readAt !== undefined }));
  },
});

/** Yours only. A "drinking near you" one stays as a mark, hidden: it's what stops a second alert for the same visit (visits.ts). */
export const deleteNotification = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    const self = await requireMember(ctx);
    const n = await ctx.db.get("notifications", args.id);
    if (!n || n.userId !== self._id) return null;
    if (n.kind === "nearby") await ctx.db.patch("notifications", n._id, { deletedAt: Date.now(), readAt: n.readAt ?? Date.now() });
    else await ctx.db.delete("notifications", n._id);
    return null;
  },
});

/** Opening Notifications marks everything read (the menu's dot goes). */
export const markNotificationsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const self = await requireMember(ctx);
    const rows = await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", self._id)).order("desc").take(100);
    const now = Date.now();
    for (const n of rows) if (n.readAt === undefined) await ctx.db.patch("notifications", n._id, { readAt: now });
    return null;
  },
});

/** Sign-up checks whether a username is free; usernames are public anyway. */
export const allUsernames = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("users").take(5000);
    return rows.flatMap((u) => (u.username ? [u.username] : []));
  },
});
