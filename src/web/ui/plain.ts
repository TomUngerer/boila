/** The plain drinks: a lager, wine, a cocktail or a shot, when you don't know which (PlainDrinks.tsx shows them). */
import type { Kind } from "./drinkSizes";
import { t } from "./i18n";

export type Plain = "beer" | "wine" | "cocktail" | "shot";
/** One tap logs as much as your last one of that kind, or the usual (PLAIN_ML). */
export const PLAIN: { key: Plain; label: string; icon: string; kind: Kind }[] = [
  { key: "beer", label: "Lager", icon: "beer-glass-full", kind: "beer" },
  { key: "wine", label: "Wine", icon: "wine-glass-full", kind: "wine" },
  { key: "cocktail", label: "Cocktail", icon: "cocktail", kind: "cocktail" },
  { key: "shot", label: "Shot", icon: "glass-full", kind: "spirit" },
];

/** A drink's name; a plain one's in your language. */
export const drinkName = (d: { name?: string; plain?: Plain } | null | undefined) => {
  const plain = PLAIN.find((p) => p.key === d?.plain);
  return plain ? t(plain.label) : d?.name ?? "";
};

/** A total that's partly a guess: no decimals from 10 up, "41.6" would claim too much. */
export const roughUnits = (n: number, rough?: boolean) => (rough && n >= 10 ? Math.round(n) : n);
