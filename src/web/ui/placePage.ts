import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { t } from "./i18n";

/** Home / Shop and Away are check-in choices, not places: they have no page to open. */
export const hasPage = (id: number | string) => ![LOCATION_HOME_ID, LOCATION_AWAY_ID].includes(Number(id));

/** `label`: what someone calls their "Away" ("Cinema"). */
type Place = { id: number | string; name: string; label?: string };

export const isAway = (p?: { id: number | string } | null) => !!p && Number(p.id) === LOCATION_AWAY_ID;

/** A place's name on its own. The two that aren't places are in the reader's language. */
export const placeName = (p: Place) => p.label || (Number(p.id) === LOCATION_HOME_ID ? t("Home / Shop") : Number(p.id) === LOCATION_AWAY_ID ? t("Away") : p.name);

/** Those two in a sentence, where a real place goes after "at": "at home". Null for a real place. */
export const notAPlace = (id: number | string) => (Number(id) === LOCATION_HOME_ID ? t("at home") : Number(id) === LOCATION_AWAY_ID ? t("somewhere else") : null);
