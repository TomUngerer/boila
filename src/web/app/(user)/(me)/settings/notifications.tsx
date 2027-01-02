import { useMe, useUpdateMe } from "@/api/me";
import { MenuGroup, MenuSwitch } from "../../../../ui/Menu";
import { AlertsSetting } from "../../../../ui/PhoneAlerts";
import { friendlyError } from "../../../../ui/errors";
import { Loading } from "../../../../ui/State";
import { toast } from "../../../../ui/toast";
import { t } from "../../../../ui/i18n";

/** What Boilà may tell you: on this phone, and which ones. */
export default function NotificationSettings() {
  const { data: me } = useMe();
  const update = useUpdateMe();
  if (!me) return <Loading />;
  const now = update.isPending ? update.variables?.updates : undefined;
  const save = (updates: { nearby_alerts?: boolean; night_nudge?: boolean }) => update.mutate({ updates }, { onError: (e) => toast(friendlyError(e, t("Couldn't save. Try again.")), "error") });
  return (
    <div className="page stack menu-page slab">
      <AlertsSetting />
      <MenuGroup note={t("Get a notification when a mate logs a drink within 1.5 km. Your location is used while the app is open.")}>
        <MenuSwitch icon="location-dot" label={t("Mates drinking near me")} checked={now?.nearby_alerts ?? (me as any).nearbyAlerts !== false} onChange={(on) => save({ nearby_alerts: on })} />
      </MenuGroup>
      <MenuGroup note={t("On a night out, if you've logged nothing for an hour and a half. Twice a night at most, on your phone only.")}>
        <MenuSwitch icon="moon" label={t("Remind me to log")} checked={now?.night_nudge ?? (me as any).nightNudge !== false} onChange={(on) => save({ night_nudge: on })} />
      </MenuGroup>
    </div>
  );
}
