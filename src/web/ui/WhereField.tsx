import { useQueryClient } from "@tanstack/react-query";
import { useSelectedLocationQuery } from "@/api/selected";
import { t } from "./i18n";
import { isAway } from "./placePage";

/** With "Away" picked: what to call it, if they like. It stays on the visit, never on the map. `now`: they're there. */
export default function WhereField({ now }: { now?: boolean }) {
  const queryClient = useQueryClient();
  const { data: location } = useSelectedLocationQuery();
  if (!location || !isAway(location)) return null;
  return (
    <div className="vf-row vf-name where-field">
      <label htmlFor="where">{t(now ? "Where are you?" : "Where was it?")}</label>
      <input id="where" type="text" maxLength={40} autoComplete="off" enterKeyHint="done" placeholder={t("Cinema, restaurant, beach…")} value={location.label ?? ""}
        onChange={(e) => queryClient.setQueryData(["selected", "location"], { ...location, label: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
    </div>
  );
}
