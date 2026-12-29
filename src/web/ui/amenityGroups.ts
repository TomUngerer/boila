import type { Attribute } from "@/api/attributes/attributes";

/** The amenities by heading, in the order they're offered (names as stored). One that isn't here goes under the last. */
const GROUPS: [string, string[]][] = [
  ["Comfort", ["Terrace", "Heated terrace", "Smoking area", "Air conditioning", "Wi-Fi", "Power sockets"]],
  ["Toilets", ["Toilet seats", "Unisex toilets", "Accessible toilet"]],
  ["Fun", ["Live music", "Karaoke", "Sports on TV", "Pub games", "Board games"]],
  ["Good to know", ["Food", "Late-night food", "Dog friendly", "Wheelchair access", "Cash only"]],
];

export function amenityGroups(all: Attribute[]) {
  const known = new Set(GROUPS.flatMap(([, names]) => names));
  return GROUPS.map(([title, names], i) => ({
    title,
    items: [
      ...names.flatMap((n) => all.find((a) => a.name === n) ?? []),
      ...(i === GROUPS.length - 1 ? all.filter((a) => !known.has(a.name)) : []),
    ],
  })).filter((g) => g.items.length);
}
