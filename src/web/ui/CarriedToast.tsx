import { useEffect } from "react";
import { takeToast } from "../carry";
import { t } from "./i18n";
import { toast } from "./toast";
import { useUndoDrink } from "./useLogDrink";

/** The message on screen when the page was refreshed or left ("Logged", with its Undo), for the time it had left. */
export default function CarriedToast() {
  const undo = useUndoDrink();
  useEffect(() => {
    const c = takeToast();
    if (!c) return;
    const id = c.undoDrink;
    toast(c.message, c.kind, { label: c.label, ms: c.ms, carried: true, action: id ? { label: t("Undo"), run: () => undo(id), undoDrink: id } : undefined });
  }, []);
  return null;
}
