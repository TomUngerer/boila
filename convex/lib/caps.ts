/** Bottle caps, given for improving places and drinks, for bringing people in and for going somewhere new, never for drinking. Used by the app too: nothing from the server in here. */
export const CAPS = { white: 1, red: 5, blue: 10, black: 25, gold: 50 } as const;
export type CapColour = keyof typeof CAPS;
export const COLOURS = Object.keys(CAPS) as CapColour[];

/** For each person who joins from your invite link and becomes your mate (people.ts, follow). */
export const INVITE_CAPS: { n: number; colour: CapColour } = { n: 10, colour: "white" };

/** For a first time in a bar: once each, however often you go back or whatever you have. */
export const VISIT_CAP: CapColour = "white";

/** With this many points from places and drinks (invites and visits say nothing about someone's corrections), the admins are asked if someone gets the Boilà cap. */
export const EDITOR_POINTS = 100;

/** Has the Boilà cap: an editor or an admin. Not while they're stopped. */
export const hasBoilaCap = (u: { editor?: "asked" | "yes" | "no"; isAdmin?: boolean; noEdits?: boolean }) => !u.noEdits && (u.editor === "yes" || !!u.isAdmin);

/** What it was for, printed on it: a place, a drink, what a place serves, someone who joined, or a first time in a bar. */
export type CapFor = "place" | "drink" | "menu" | "invite" | "visit";
export const capFor = (e: { kind: "place" | "drink"; menu?: unknown }): CapFor => (e.menu ? "menu" : e.kind);

type Values = Record<string, unknown>;
const filled = (x: unknown) => x !== null && x !== undefined && x !== "" && !(Array.isArray(x) && !x.length);

/** The cap an admin is offered first, by how much was filled in. They judge how good it is; gold only comes from them. */
export function suggestCap(e: { kind: "place" | "drink"; added: boolean; menu?: unknown; changes: { field: string; to: unknown }[] }, now: Values): CapColour {
  if (e.menu) return "white";
  if (e.added) {
    if (e.kind === "drink") {
      const n = ["brewery", "alcohol_percentage", "type", "country"].filter((k) => filled(now[k])).length;
      return n === 4 ? "blue" : n >= 2 ? "red" : "white";
    }
    const n = [now.type, now.address, now.opening, now.website ?? now.instagram, now.attributes].filter(filled).length;
    return filled(now.opening) && n >= 4 ? "black" : n >= 3 ? "blue" : n ? "red" : "white";
  }
  const fields = e.changes.filter((c) => c.field !== "latitude" && c.field !== "longitude" && filled(c.to)).map((c) => c.field);
  return fields.includes("opening") || fields.includes("happy") || fields.length >= 3 ? "red" : "white";
}
