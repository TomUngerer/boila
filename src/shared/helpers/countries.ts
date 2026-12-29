import { COUNTRIES } from "../../../convex/lib/countries";

/** Countries are kept in English: their names in French, and the words someone might search them by. */
const CODE = new Map(COUNTRIES.map(([code, name]) => [name, code]));
const names = (language: string) => { try { return new Intl.DisplayNames([language], { type: "region" }); } catch { return null; } };
const french = names("fr");

export function countryName(name: string, language: string) {
  const code = CODE.get(name);
  return (language === "fr" && code && french?.of(code)) || name;
}

const ASIA = new Set("AF BD BN BT CN HK ID IN JP KG KH KP KR KZ LA LK MM MN MO MV MY NP PH PK SG TH TJ TL TM TW UZ VN".split(" "));

/** The nationalities that don't start like their country. */
const PEOPLE: Record<string, string[]> = {
  FR: ["french"], IE: ["irish"], NL: ["dutch", "holland", "hollandais"], ES: ["spanish"], DK: ["danish"],
  GB: ["british", "english", "scottish", "anglais", "écossais"], US: ["american", "américain"],
};

/** "Japan" → Japan, Japon, and the words for Asia. */
export function countryWords(name: string) {
  return [name, countryName(name, "fr"), ...(PEOPLE[CODE.get(name) ?? ""] ?? []), ...(ASIA.has(CODE.get(name) ?? "") ? ["asia", "asian", "asie", "asiatique"] : [])];
}

/** The start of a nationality, which is its country's too: "belge" → "belg", "japonaise" → "japon". */
export function nationStem(word: string) {
  const stem = word.replace(/(aise?|oise?|ienne|ien|ian|ese|gnole?|ande?|aine?|an|e)$/, "");
  return stem.length > 3 ? stem : word;
}
