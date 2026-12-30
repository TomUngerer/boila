import { version } from "../../../package.json";

/** "0.9" for 0.9.0. */
export const VERSION = version.replace(/\.0$/, "");
/** Until 1.0, the sign-in screens say it isn't finished. Setting 1.0.0 in package.json takes that away. */
export const UNFINISHED = version.startsWith("0.");
