import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";

/** Home / Shop and Away are check-in choices, not places: they have no page to open. */
export const hasPage = (id: number | string) => ![LOCATION_HOME_ID, LOCATION_AWAY_ID].includes(Number(id));
