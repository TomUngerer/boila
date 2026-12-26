import { format } from "date-fns";

/** Value for <input type="datetime-local"> in local time. */
export const toLocalInput = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm");
export const fromLocalInput = (s: string) => (s ? new Date(s) : new Date());
