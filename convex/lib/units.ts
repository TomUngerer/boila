/** calculateUnits from the app: UK units, rounded to one decimal. */
export function calculateUnits(ml: number, abv: number) {
  const units = ((ml * abv) / 1000) * 0.789;
  return Math.round((units + Number.EPSILON) * 10) / 10;
}
export const round = (x: number, places: number) => {
  const f = 10 ** places;
  return Math.round((x + Number.EPSILON) * f) / f;
};
