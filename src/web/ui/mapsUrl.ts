/** Opens a place in the phone's own maps: Apple Maps on Apple devices, Google Maps everywhere else. Both links open the app when it's there. */
export function mapsUrl(name: string, lat: number | string, lng: number | string) {
  const at = `${lat},${lng}`;
  // iPads call themselves Macs, which is fine here.
  const apple = typeof navigator !== "undefined" && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  // Google takes a name or a point, not both: the point is always the right place.
  return apple
    ? `https://maps.apple.com/?ll=${at}&q=${encodeURIComponent(name)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(at)}`;
}
