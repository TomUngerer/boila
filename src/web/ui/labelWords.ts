import { normalizeString } from "@/helpers/normalizeString";
import { t } from "./i18n";

/** Other ways to say a drink's label (names as stored). */
const ALSO: Record<string, string> = {
  Organic: "bio biologique",
  "Gluten free": "sans gluten",
  Local: "locale locaux marseille marseillais provence provencal",
  "Rice beer": "riz",
};

/** The words to find a label by: its name, in both languages, and the others people use. */
export const labelWords = (name: string) => `${name} ${t(name)} ${ALSO[name] ?? ""}`.split(/\s+/).map(normalizeString).filter(Boolean);
