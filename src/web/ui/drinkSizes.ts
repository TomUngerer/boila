/** The sizes to offer for a drink, and the one you had last: the check-in's drink step and a past visit's drink. */
import { drinkIcon } from "./drinkIcon";
import { nf } from "./i18n";

/** "25 cl" for glasses and up, "2 cl" for spirits: how French bars say it. */
export const fmtSize = (ml: number) => `${nf(ml / 10)} cl`;

export type Size = { ml: number; label: string; icon: string; scale?: number };
/** The sizes French bars pour, by kind of drink. */
export const SIZES: Record<"beer" | "wine" | "spirit" | "cocktail", Size[]> = {
  beer: [
    { ml: 125, label: "Galopin", icon: "/assets/images/quickadd-half.svg", scale: 0.75 },
    { ml: 250, label: "Demi", icon: "/assets/images/quickadd-half.svg" },
    { ml: 330, label: "Bottle", icon: "/assets/images/quickadd-bottle.svg" },
    { ml: 500, label: "Pint", icon: "/assets/images/quickadd-mug.svg" },
  ],
  wine: [
    // Glasses only: a jug or a bottle is usually shared, and "Other size" takes one that wasn't.
    { ml: 120, label: "Small glass", icon: "/assets/images/quickadd-wine-glass.svg", scale: 0.7 },
    { ml: 180, label: "Medium glass", icon: "/assets/images/quickadd-wine-glass.svg", scale: 0.85 },
    { ml: 250, label: "Large glass", icon: "/assets/images/quickadd-wine-glass.svg" },
  ],
  spirit: [
    { ml: 20, label: "Single", icon: "/assets/images/quickadd-shot.svg", scale: 0.55 },
    { ml: 40, label: "Double", icon: "/assets/images/quickadd-shot.svg", scale: 0.75 },
    { ml: 60, label: "Triple", icon: "/assets/images/quickadd-shot.svg", scale: 0.9 },
  ],
  cocktail: [
    // Low, tall, and the round one of a spritz or a gin and tonic.
    { ml: 120, label: "Short drink", icon: "/assets/images/quickadd-short.svg" },
    { ml: 200, label: "Long drink", icon: "/assets/images/quickadd-long.svg" },
    { ml: 300, label: "Balloon glass", icon: "/assets/images/quickadd-balloon.svg" },
  ],
};
export const kindOf = (drink: any): Kind => {
  if (String(drink?.type?.name ?? "").toLowerCase() === "cocktail") return "cocktail";
  const icon = drinkIcon(drink);
  return icon === "wine-glass-full" ? "wine" : icon === "glass-full" ? "spirit" : "beer";
};

export type Kind = keyof typeof SIZES;

/** A first one of each plain drink (PlainDrinks.tsx). */
export const PLAIN_ML = { beer: 500, wine: 120, cocktail: 200, shot: 40 };
export const plainMl = (drink: any) => PLAIN_ML[drink?.plain as keyof typeof PLAIN_ML] ?? "";

const LAST_ML = "boila:last-ml";
const sizesHad = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(LAST_ML) ?? "{}"); } catch { return {}; } };
/** The size you last had of this drink, or of its kind: never a pint of gin because the last one was a beer. */
export const lastMl = (drinkId: any, kind: Kind) => { const had = sizesHad(); return had[drinkId] ?? had[kind] ?? ""; };
export const rememberMl = (drinkId: any, kind: Kind, ml: string) => { try { localStorage.setItem(LAST_ML, JSON.stringify({ ...sizesHad(), [drinkId]: ml, [kind]: ml })); } catch { /* blocked or full */ } };
