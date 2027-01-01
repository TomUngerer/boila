/** One glyph per kind of drink: beer glass, wine glass, cider bottle, cocktail glass, spirits tumbler. */
export function drinkIcon(drink: any) {
  const type = String(drink?.type?.name ?? "").toLowerCase();
  const sub = String(drink?.subtype?.name ?? "").toLowerCase();
  // A plain one (PlainDrinks.tsx) says what it is by itself.
  if (drink?.plain === "shot") return "glass-full";
  if (drink?.plain === "wine") return "wine-glass-full";
  if (type === "cocktail" || drink?.plain === "cocktail") return "cocktail";
  if (/wine|vin|rosé|rose|champagne/.test(type + " " + sub)) return "wine-glass-full";
  if (/cider|cidre/.test(type)) return "bottle-full";
  if (/spirit|spiritueux|pastis|whisk|rhum|rum|gin|vodka/.test(type + " " + sub)) return "glass-full";
  return "beer-glass-full";
}
