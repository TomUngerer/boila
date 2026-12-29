/** The beer behind Today, while it's being tried out: on this phone only, from Settings, for admins. */
const KEY = "boila-beer";
export const beerOn = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const setBeer = (on: boolean) => { try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* blocked storage */ } };
