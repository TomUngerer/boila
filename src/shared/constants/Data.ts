// The seed creates these two first (convex/seed.ts), so they are always 1 and 2.
export const LOCATION_HOME_ID = 1;
export const LOCATION_HOME_NAME = "Home / Shop";
export const LOCATION_AWAY_ID = 2;
export const LOCATION_AWAY_NAME = "Away";

export type LanguageValues = "en" | "fr";

export const LANGUAGES = [
  { label: "English", value: "en", flag: "🇬🇧" },
  { label: "French", value: "fr", flag: "🇫🇷" },
];

export type CurrentCityValues = "away" | "mrs" | "nce" | "ncy" | "ncl" | "ldn";

export const CURRENT_CITIES = [
  { label: "Away", value: "away" },
  { label: "Marseille", value: "mrs" },
  { label: "Nice", value: "nce" },
  { label: "Annecy", value: "ncy" },
  { label: "Newcastle", value: "ncl" },
  { label: "London", value: "ldn" },
];

export type GenderValues =
  | "male"
  | "female"
  | "non-binary"
  | "prefer-not-to-say"
  | "other";

export const GENDERS = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
  { label: "Non binary", value: "non-binary" },
  { label: "Prefer not to say", value: "prefer-not-to-say" },
  { label: "Other", value: "other" },
];

export const WELLBEING_STATES = [
  { id: 1, emoji: "😄", label: "Great" },
  { id: 2, emoji: "🙂", label: "Okay" },
  { id: 3, emoji: "😑", label: "Groggy" },
  { id: 4, emoji: "🤕", label: "Hungover" },
  { id: 5, emoji: "🤢", label: "Awful" },
];
