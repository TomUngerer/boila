/** The last night that was gone over, on this phone. Cleared on sign-out (saved.ts). */
const CHECKED = "boila:night-checked";
export const wasChecked = (night: string) => { try { return localStorage.getItem(CHECKED) === night; } catch { return false; } };
export const setChecked = (night: string) => { try { localStorage.setItem(CHECKED, night); } catch { /* blocked: asked again next time */ } };
