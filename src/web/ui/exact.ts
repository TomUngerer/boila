/** For what must be typed letter by letter (a handle, a password, a link): no capital put in, nothing corrected or underlined. */
export const EXACT = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;

/** An Instagram handle from whatever was typed or pasted: "@Bar_du.Port", or the page's link. */
export const instagramHandle = (s: string) => {
  const link = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]*)/i.exec(s.trim());
  return (link ? link[1] : s).replace(/\s/g, "").replace(/^@/, "").toLowerCase();
};
