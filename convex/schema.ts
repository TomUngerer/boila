/**
 * Boilà: a Convex port of the Pints of Nice Android app (v1.1.4, the
 * ~/Desktop/Sites/pon2025 source). Tables follow its Supabase schema one to
 * one; ids become Convex ids, snake_case becomes camelCase, timestamps are
 * milliseconds.
 */
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const gender = v.union(
  v.literal("male"),
  v.literal("female"),
  v.literal("non-binary"),
  v.literal("prefer-not-to-say"),
  v.literal("other"),
);
/** "mrs": Marseillais, an Easter egg. French, with some of the app's texts said differently. */
export const language = v.union(v.literal("en"), v.literal("fr"), v.literal("mrs"));
export const attributeType = v.union(v.literal("drink"), v.literal("location"));

export const editKind = v.union(v.literal("place"), v.literal("drink"));
/** Bottle caps (lib/caps.ts): what they're worth, and what for. */
export const capColour = v.union(v.literal("white"), v.literal("red"), v.literal("blue"), v.literal("black"), v.literal("gold"));
export const capFor = v.union(v.literal("place"), v.literal("drink"), v.literal("menu"), v.literal("invite"), v.literal("visit"));
/** A form's value: a text, a number (or the number of a type or country), numbers (of amenities), or rows of hours. */
export const editValue = v.union(v.null(), v.string(), v.number(), v.array(v.number()), v.array(v.object({ days: v.array(v.number()), open_time: v.string(), close_time: v.string() })));

export const plainKind = v.union(v.literal("beer"), v.literal("wine"), v.literal("cocktail"), v.literal("shot"));

export default defineSchema({
  /** Auth emails caught on a local dev backend (DEV_EMAIL_INBOX=1). */
  devEmails: defineTable({ to: v.array(v.string()), subject: v.optional(v.string()), text: v.optional(v.string()), html: v.optional(v.string()) }),

  /** The six digits in a sign-up email, and the link's own code they stand for (emailCodes.ts). Gone within the hour. */
  emailCodes: defineTable({ email: v.string(), digits: v.string(), code: v.string(), tries: v.number() }).index("by_email", ["email"]),

  /** Next numeric id per table (the app's ids are integers). */
  counters: defineTable({ table: v.string(), next: v.number() }).index("by_table", ["table"]),

  // ---------------------------------------------------------------- people
  /** profiles. Created empty at sign-up; the sign-up form fills it. */
  users: defineTable({
    email: v.optional(v.string()),
    username: v.optional(v.string()), // lowercase, unique
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    dob: v.optional(v.string()), // YYYY-MM-DD
    gender: v.optional(gender),
    height: v.optional(v.number()), // cm
    weight: v.optional(v.number()), // kg
    avatarId: v.optional(v.id("avatars")), // a stock avatar
    imageId: v.optional(v.id("_storage")), // or an uploaded photo
    imageUrl: v.optional(v.string()),
    language: v.optional(language),
    city: v.optional(v.string()), // CURRENT_CITIES value
    userNumber: v.optional(v.number()),
    isAdmin: v.optional(v.boolean()), // profiles.group === "admin"
    // An admin stopped their additions and corrections to places and drinks (edits.setStopped).
    noEdits: v.optional(v.boolean()),
    // The Boilà cap (edits.ts): "yes", their corrections go live at once. "asked": they have the points, an admin decides. "no": one did.
    editor: v.optional(v.union(v.literal("asked"), v.literal("yes"), v.literal("no"))),
    // "A buddy is drinking near you" alerts. Off: false (unset is on).
    nearbyAlerts: v.optional(v.boolean()),
    // "All logged?" when a night out goes quiet (nudge.ts). Off: false (unset is on). `nudged`: how many that night, and the last.
    nightNudge: v.optional(v.boolean()),
    nudged: v.optional(v.object({ until: v.number(), at: v.number(), n: v.number() })),
    // Whose invite link they joined with: that person has bottle caps for it (caps.ts).
    invitedBy: v.optional(v.id("users")),
    // A new account that hasn't seen the welcome screens yet.
    welcome: v.optional(v.boolean()),
    // Signed up with Google: there's no password to change or to ask for.
    googleOnly: v.optional(v.boolean()),
    // Ninja mode: nobody else sees any of their visits, or that they were on someone's (lib/buddies.ts). Off when unset.
    ninja: v.optional(v.boolean()),
    // Where the app last was, rounded to ~100 m, while open with location allowed.
    // Only for those alerts; ignored after 2 hours, cleared when they're turned off.
    // In their invite link: whoever opens it becomes a buddy without asking (people.ts).
    inviteCode: v.optional(v.string()),
    lastPos: v.optional(v.object({ lat: v.number(), lng: v.number(), at: v.number() })),
  })
    .index("by_username", ["username"])
    .index("by_no_edits", ["noEdits"])
    .index("by_editor", ["editor"])
    .index("by_email", ["email"])
    .index("by_admin", ["isAdmin"])
    .index("by_invite", ["inviteCode"])
    .index("by_invited_by", ["invitedBy"])
    .searchIndex("search_username", { searchField: "username" }),

  avatarTypes: defineTable({
    num: v.number(), name: v.string(), description: v.optional(v.string()) }).index("by_num", ["num"]),
  avatars: defineTable({
    num: v.number(), name: v.string(), slug: v.string(), typeId: v.optional(v.id("avatarTypes")) }).index("by_num", ["num"]),

  /** friends: one row per follow (userId follows friendId). */
  friends: defineTable({ userId: v.id("users"), friendId: v.id("users") })
    .index("by_user", ["userId", "friendId"])
    .index("by_friend", ["friendId"]),

  friendGroups: defineTable({
    num: v.number(), // the app's numeric id
    userId: v.id("users"),
    title: v.string(),
    friendIds: v.array(v.id("users")),
  }).index("by_user", ["userId"]).index("by_num", ["num"]),

  /** Glasses raised to buddies (cheers.ts): one row per direction, `at` is the last time. */
  cheers: defineTable({ userId: v.id("users"), friendId: v.id("users"), at: v.number() })
    .index("by_user", ["userId", "friendId"])
    .index("by_friend", ["friendId"]),

  notifications: defineTable({
    userId: v.id("users"),
    body: v.string(),
    // Shown in the list (the bell's dot goes), and opened or ticked off ("Read" in the list).
    seenAt: v.optional(v.number()),
    readAt: v.optional(v.number()),
    // What happened, so the app can phrase it in the reader's language.
    kind: v.optional(v.union(v.literal("follow"), v.literal("buddies"), v.literal("with"), v.literal("nearby"), v.literal("review"), v.literal("join"), v.literal("invite"), v.literal("moved"), v.literal("off"), v.literal("dropped"), v.literal("there"), v.literal("invited"), v.literal("edit_ok"), v.literal("edit_no"), v.literal("cap"), v.literal("editor"), v.literal("editor_ask"), v.literal("live_edit"), v.literal("live_add"), v.literal("cheers"), v.literal("cheers_back"))),
    actor: v.optional(v.string()),
    place: v.optional(v.string()),
    // The place's number, when it's about one with a page. "nearby": also the drink, how far it was, and the visit (one alert per visit).
    placeNum: v.optional(v.number()),
    drink: v.optional(v.string()),
    // "edit_ok", "edit_no": the drink it was about (or placeNum), and why not.
    drinkNum: v.optional(v.number()),
    reason: v.optional(v.string()),
    // "edit_ok", "cap" (something they added was kept): the bottle cap it earned, and what for.
    cap: v.optional(capColour),
    capFor: v.optional(capFor),
    metres: v.optional(v.number()),
    visitId: v.optional(v.id("visits")),
    // Deleted by its reader, but kept so the same visit doesn't alert them again.
    deletedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_actor", ["actor"]),

  // ------------------------------------------------------------- reference
  countries: defineTable({
    num: v.number(), name: v.string(), nameFr: v.optional(v.string()) }).index("by_name", ["name"]).index("by_num", ["num"]),
  drinkTypes: defineTable({
    num: v.number(), name: v.string(), nameFr: v.optional(v.string()) }).index("by_num", ["num"]),
  drinkSubtypes: defineTable({
    num: v.number(), // the app's numeric id
    typeId: v.id("drinkTypes"),
    name: v.string(),
    nameFr: v.optional(v.string()),
  }).index("by_type", ["typeId"]).index("by_num", ["num"]),
  locationTypes: defineTable({
    num: v.number(), name: v.string(), nameFr: v.optional(v.string()) }).index("by_num", ["num"]),
  /** Amenities of a place, or traits of a drink. `icon` is an IcoMoon glyph name. */
  attributes: defineTable({
    num: v.number(), // the app's numeric id
    type: attributeType,
    name: v.string(),
    icon: v.optional(v.string()),
    description: v.optional(v.string()),
  }).index("by_type", ["type"]).index("by_num", ["num"]),

  // ---------------------------------------------------------------- places
  locations: defineTable({
    num: v.number(), // the app's numeric id
    name: v.string(),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    postcode: v.optional(v.string()),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    typeId: v.optional(v.id("locationTypes")),
    instagram: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    wifi: v.optional(v.string()),
    attributeIds: v.array(v.id("attributes")),
    favouriteCount: v.number(),
    /** "home" (Home / Shop) and "away" are the two special places. */
    special: v.optional(v.union(v.literal("home"), v.literal("away"))),
    /** "node/123" for places imported from OpenStreetMap (seed:marseille), so a rerun updates them. */
    osmId: v.optional(v.string()),
  })
    .index("by_special", ["special"])
    .index("by_osm", ["osmId"])
    .searchIndex("search_name", { searchField: "name" }).index("by_num", ["num"]),

  /** opening_hours and happy_hours share a shape. days: 1 = Monday … 7 = Sunday (the form and the open-now check use this). */
  openingHours: defineTable({
    num: v.number(), // the app's numeric id
    locationId: v.id("locations"),
    days: v.array(v.number()),
    openTime: v.string(), // "HH:MM"
    closeTime: v.string(),
  }).index("by_location", ["locationId"]).index("by_num", ["num"]),
  happyHours: defineTable({
    num: v.number(), // the app's numeric id
    locationId: v.id("locations"),
    days: v.array(v.number()),
    openTime: v.string(),
    closeTime: v.string(),
  }).index("by_location", ["locationId"]).index("by_num", ["num"]),

  // ---------------------------------------------------------------- drinks
  drinks: defineTable({
    num: v.number(), // the app's numeric id
    name: v.string(),
    brewery: v.optional(v.string()),
    countryId: v.optional(v.id("countries")),
    typeId: v.optional(v.id("drinkTypes")),
    subtypeId: v.optional(v.id("drinkSubtypes")),
    abv: v.optional(v.number()), // alcohol_percentage
    attributeIds: v.array(v.id("attributes")),
    favouriteCount: v.number(),
    /** "A lager", "a shot": for when you don't know which. Its strength is a guess, and no bar serves it (seed:plainDrinks). */
    plain: v.optional(plainKind),
  }).searchIndex("search_name", { searchField: "name" }).index("by_num", ["num"]),

  /** Members' corrections waiting for an admin, and what they added, to look over (edits.ts). */
  edits: defineTable({
    kind: editKind,
    num: v.number(), // the place's or drink's number
    added: v.boolean(), // already live: a new place or drink, or see `menu` and `live`; otherwise a change that isn't
    live: v.optional(v.boolean()), // an editor's change: not a new place or drink
    userId: v.id("users"),
    status: v.union(v.literal("waiting"), v.literal("approved"), v.literal("refused")),
    changes: v.array(v.object({ field: v.string(), from: editValue, to: editValue })),
    menu: v.optional(v.array(v.object({ drinkId: v.id("drinks"), gone: v.boolean() }))), // what a place serves, already live (menus.ts)
    at: v.number(), // when it was last sent
    reviewedBy: v.optional(v.id("users")),
    reason: v.optional(v.string()),
    cap: v.optional(v.union(capColour, v.null())), // given when approved; null: an admin gave none, or a better one the same day took over
  })
    .index("by_status", ["status", "at"])
    .index("by_user", ["userId", "status", "added"])
    .index("by_target", ["kind", "num"]),

  /** location_drinks: which drinks a place serves, from what people logged there or added by hand (lib/menu.ts). */
  locationDrinks: defineTable({
    locationId: v.id("locations"),
    drinkId: v.id("drinks"),
    visitDrinkId: v.optional(v.id("visitDrinks")),
    byHand: v.optional(v.boolean()), // stays when the logs behind it go
    confirmedAt: v.optional(v.number()), // last logged or added
    goneAt: v.optional(v.number()), // not there any more
  })
    .index("by_location", ["locationId", "drinkId"])
    .index("by_drink", ["drinkId"])
    .index("by_visit_drink", ["visitDrinkId"]),

  // ---------------------------------------------------------------- visits
  /** user_visits. A visit lasts until `expires` (the next 8 AM). */
  visits: defineTable({
    userId: v.id("users"),
    locationId: v.id("locations"),
    timestamp: v.number(),
    expires: v.number(),
    isPrivate: v.boolean(),
    attendeeIds: v.array(v.id("users")),
    /** "Away" only: what they call it ("Cinema"). Words on this visit, never a place on the map. */
    where: v.optional(v.string()),
  })
    .index("by_user_time", ["userId", "timestamp"])
    .index("by_location_time", ["locationId", "timestamp"]),

  /** user_visit_attendees: who was with whom, for "visits together". */
  visitAttendees: defineTable({ visitId: v.id("visits"), userId: v.id("users") })
    .index("by_visit", ["visitId"])
    .index("by_user", ["userId"]),

  /** user_visit_drinks */
  visitDrinks: defineTable({
    visitId: v.id("visits"),
    userId: v.id("users"),
    locationId: v.id("locations"),
    drinkId: v.id("drinks"),
    ml: v.number(),
    abv: v.number(),
    timestamp: v.number(),
  })
    .index("by_visit", ["visitId", "timestamp"])
    .index("by_user_time", ["userId", "timestamp"])
    .index("by_drink_time", ["drinkId", "timestamp"])
    .index("by_location_time", ["locationId", "timestamp"])
    .index("by_location_drink", ["locationId", "drinkId"]),

  /** Phones that get notifications with the app closed (push.ts). */
  pushDevices: defineTable({
    userId: v.id("users"),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_endpoint", ["endpoint"]),

  /** Who's on the way to whom, and who was asked out (outings.ts). */
  outings: defineTable({
    userId: v.id("users"),
    hostId: v.id("users"),
    locationId: v.id("locations"),
    /** "there": they've got there, kept so the host's Today can say so. */
    status: v.union(v.literal("invited"), v.literal("going"), v.literal("there")),
    /** The bar it was before the host moved everyone to this one: their card says it changed. */
    from: v.optional(v.id("locations")),
    at: v.number(),
    expires: v.number(),
    /** Said no: kept until it's over, so it can be undone. */
    left: v.optional(v.boolean()),
    /** The host has taken that no off their list. Kept, so they can't be asked again before tomorrow. */
    cleared: v.optional(v.boolean()),
  })
    .index("by_user", ["userId", "hostId"])
    .index("by_host", ["hostId"]),

  /** wellbeing: how you felt the day after. state: 1 Great … 5 Awful. */
  wellbeing: defineTable({
    num: v.number(), // the app's numeric id
    userId: v.id("users"),
    date: v.string(), // dd/MM/yyyy, as the app writes it
    state: v.number(),
    comment: v.optional(v.string()),
    units: v.optional(v.number()),
  }).index("by_user_date", ["userId", "date"]).index("by_num", ["num"]),

  // ------------------------------------------------------- likes, dislikes
  favouriteDrinks: defineTable({ userId: v.id("users"), drinkId: v.id("drinks") })
    .index("by_user", ["userId", "drinkId"])
    .index("by_drink", ["drinkId"]),
  /** Places you've been, ticked by hand (checking in counts on its own). */
  beenLocations: defineTable({ userId: v.id("users"), locationId: v.id("locations") })
    .index("by_location", ["locationId"])
    .index("by_user", ["userId", "locationId"]),
  dislikedDrinks: defineTable({ userId: v.id("users"), drinkId: v.id("drinks") })
    .index("by_drink", ["drinkId"])
    .index("by_user", ["userId", "drinkId"]),
  favouriteLocations: defineTable({ userId: v.id("users"), locationId: v.id("locations") })
    .index("by_user", ["userId", "locationId"])
    .index("by_location", ["locationId"]),
  dislikedLocations: defineTable({ userId: v.id("users"), locationId: v.id("locations") })
    .index("by_location", ["locationId"])
    .index("by_user", ["userId", "locationId"]),
  favouriteCrawls: defineTable({ userId: v.id("users"), crawlId: v.id("crawls") })
    .index("by_user", ["userId", "crawlId"])
    .index("by_crawl", ["crawlId"]),

  // ---------------------------------------------------------------- crawls
  crawls: defineTable({
    num: v.number(), // the app's numeric id
    creatorId: v.optional(v.id("users")),
    title: v.string(),
    excerpt: v.optional(v.string()),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    isFeatured: v.boolean(),
    locationIds: v.array(v.id("locations")),
  })
    .index("by_creator", ["creatorId"])
    .index("by_featured", ["isFeatured"]).index("by_num", ["num"]),

  userCrawls: defineTable({
    userId: v.id("users"),
    crawlId: v.id("crawls"),
    attendeeIds: v.array(v.id("users")),
    isCompleted: v.boolean(),
    completedIds: v.array(v.id("locations")),
    skippedIds: v.array(v.id("locations")),
  }).index("by_user", ["userId", "crawlId"]),
});
