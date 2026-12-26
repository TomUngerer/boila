/** The `code` query parameter of an emailed auth link (verify, magic link, reset). */
export function useCode() {
  return new URLSearchParams(window.location.search).get("code");
}
