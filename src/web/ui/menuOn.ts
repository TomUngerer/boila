import { FEATURES } from "./features";

const TABS = ["/", "/explore", "/calendar", "/me", ...(FEATURES.crawls ? ["/crawls"] : [])];

/** The screens with the menu at the bottom on phones: the tabs, and the stats pages. Wider screens always have it, on the side. */
export const menuOn = (path: string) => TABS.includes(path) || path === "/stats" || path.startsWith("/stats/");
