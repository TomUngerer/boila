import { useEffect, useState, useSyncExternalStore } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { fr } from "date-fns/locale";
import { currentLang, t } from "../ui/i18n";

const subscribe = (l: () => void) => {
  addEventListener("online", l);
  addEventListener("offline", l);
  return () => { removeEventListener("online", l); removeEventListener("offline", l); };
};
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

/** True once `on` has stayed true for `ms`; false again as soon as it's false. */
export function useLate(on: boolean, ms: number) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    setLate(false);
    if (!on) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => clearTimeout(timer);
  }, [on, ms]);
  return on && late;
}

/** "14:32", "yesterday at 22:10", "12 Dec at 22:10". */
export function savedWhen(at: number) {
  const time = format(at, "HH:mm");
  if (isToday(at)) return time;
  if (isYesterday(at)) return t("yesterday at %{time}", { time });
  return t("%{day} at %{time}", { day: format(at, "d MMM", { locale: currentLang() === "fr" ? fr : undefined }), time });
}
