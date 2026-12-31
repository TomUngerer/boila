import { useCallback, useMemo } from "react";
import { usePlaceAttributes } from "@/api/attributes/attributes";
import { normalizeString } from "@/helpers/normalizeString";
import type { Attribute } from "@/api/attributes/attributes";
import { t } from "./i18n";

/** Other ways to say a drink's label (names as stored). */
const ALSO: Record<string, string> = {
  Organic: "bio biologique",
  "Gluten free": "sans gluten",
  Local: "locale locaux marseille marseillais provence provencal",
  "Rice beer": "riz",
  Unfiltered: "non filtre trouble cloudy",
  "Barrel aged": "vieilli barrique bois wood",
  "Natural wine": "nature naturel",
  "Alcohol free": "sans alcool",
  "Low alcohol": "peu alcoolisee leger light",
};

/** The words to find a label by: its name, in both languages, and the others people use. */
export const labelWords = (name: string) => `${name} ${t(name)} ${ALSO[name] ?? ""}`.split(/\s+/).map(normalizeString).filter(Boolean);

/** Those with all of these labels. */
export const withLabels = <T extends { attributes?: number[] | null }>(list: T[], ids: number[]) =>
  (ids.length ? list.filter((x) => ids.every((id) => x.attributes?.includes(id))) : list);

/** The ticked ones, as the address keeps them: "1,6". */
export const labelIds = (has: string | undefined) => (has ?? "").split(",").map(Number).filter((n) => n > 0);

/** The numbers of these types: the seed makes them in this order. */
export const BEER = 1, WINE = 2, CIDER = 3;

/** Labels that only mean something for some types. The others are for any drink. */
const ONLY: Record<string, number[]> = {
  "Rice beer": [BEER],
  "Barrel aged": [BEER],
  "Natural wine": [WINE],
  Unfiltered: [BEER, WINE, CIDER],
};
export const labelFits = (name: string, type: number | undefined) => !ONLY[name] || (type !== undefined && ONLY[name].includes(type));

/** Worked out from the strength, so nobody ticks them. Numbers far from the stored labels'. */
const FREE = 9001, LOW = 9002;
export const STRENGTHS = [
  { id: FREE, type: "drink", name: "Alcohol free", icon: "ban" },
  { id: LOW, type: "drink", name: "Low alcohol", icon: "feather" },
] as Attribute[];

/** A drink with its strength's label: free up to 0.5%, low up to 3.5%. None when its strength isn't known. */
export function withStrength<T extends { alcohol_percentage?: number | null; attributes?: number[] | null }>(d: T): T {
  const abv = d.alcohol_percentage;
  if (abv == null || abv > 3.5) return d;
  return { ...d, attributes: [...(d.attributes ?? []), abv <= 0.5 ? FREE : LOW] };
}

/** The words for what a place has, to search it by: "terrasse", "wifi". */
export function usePlaceWords() {
  const { data } = usePlaceAttributes();
  const words = useMemo(() => new Map((data ?? []).map((a) => [a.id, labelWords(a.name)])), [data]);
  return useCallback((l: { attributes?: number[] | null }) => (l.attributes ?? []).flatMap((id) => words.get(id) ?? []), [words]);
}
