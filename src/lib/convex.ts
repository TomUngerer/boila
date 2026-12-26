import { ConvexReactClient } from "convex/react";

let url = import.meta.env.PUBLIC_CONVEX_URL;
if (!url) {
  throw new Error("PUBLIC_CONVEX_URL is not set. Add it to .env.local.");
}

// Dev on a phone: the page comes from this computer's network address, so the
// local backend must be reached there too, not at the phone's own 127.0.0.1.
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?/;
if (import.meta.env.DEV && local.test(url) && !["localhost", "127.0.0.1"].includes(location.hostname)) {
  url = url.replace(/^http:\/\/[^:/]+/, `http://${location.hostname}`);
}

/** One client per page, shared by every island on it. */
export const convex = new ConvexReactClient(url);
