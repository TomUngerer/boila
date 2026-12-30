// The seed creates these two first (convex/seed.ts), so they are always 1 and 2.
export const LOCATION_HOME_ID = 1;
export const LOCATION_HOME_NAME = "Home / Shop";
export const LOCATION_AWAY_ID = 2;
export const LOCATION_AWAY_NAME = "Away";

export type LanguageValues = "en" | "fr";
/** What an account can choose. To the rest of the app, Marseillais is French (useStrings). */
export type AccountLanguage = LanguageValues | "mrs";

/** Each in its own words, whichever one the app is in. */
export const LANGUAGES = [
  { label: "English", value: "en", flag: "🇬🇧" },
  { label: "Français", value: "fr", flag: "🇫🇷" },
];
/** For the account's settings only: the sign-in screens keep to the two real ones. Marseille's flag is drawn in ui/Flag.tsx. */
export const ACCOUNT_LANGUAGES = [...LANGUAGES, { label: "Marseillais", value: "mrs", flag: "" }];

export const GENDERS = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
  { label: "Non binary", value: "non-binary" },
  { label: "Prefer not to say", value: "prefer-not-to-say" },
  { label: "Other", value: "other" },
];

export const WELLBEING_STATES = [
  { id: 1, label: "Great" },
  { id: 2, label: "Okay" },
  { id: 3, label: "Groggy" },
  { id: 4, label: "Hungover" },
  { id: 5, label: "Awful" },
];
