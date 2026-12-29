/** One glyph per type of place (English or French names). */
export function placeIcon(type: string | undefined) {
  const s = String(type ?? "").toLowerCase();
  if (/wine|vin|cave/.test(s)) return "wine-glass-full";
  if (/brew|brasserie artisanale|microbrasserie/.test(s)) return "keg";
  if (/craft|artisan|bar à bières/.test(s)) return "bottle-full";
  if (/irish|irlandais/.test(s)) return "clover";
  if (/pub/.test(s)) return "beer-glass-full";
  if (/music venue|concert/.test(s)) return "guitar";
  if (/club|boîte/.test(s)) return "person-dancing";
  if (/caf/.test(s)) return "coffee-cup";
  if (/restau/.test(s)) return "utensils";
  return "cocktail";
}
