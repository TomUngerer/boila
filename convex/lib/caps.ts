/** Bottle caps, given for improving places and drinks, never for drinking. Used by the app too: nothing from the server in here. */
export const CAPS = { white: 1, red: 5, blue: 10, black: 25, gold: 50 } as const;
export type CapColour = keyof typeof CAPS;
export const COLOURS = Object.keys(CAPS) as CapColour[];

/** What it was for, printed on it: a place, a drink, or what a place serves. */
export type CapFor = "place" | "drink" | "menu";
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
