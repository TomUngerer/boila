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
  return (
    <div className="page stack menu-page slab">
      <AlertsSetting />
      <MenuGroup note={t("Get a notification when a mate logs a drink within 1.5 km. Your location is used while the app is open.")}>
        <MenuSwitch icon="location-dot" label={t("Mates drinking near me")} checked={update.isPending ? !!update.variables?.updates.nearby_alerts : (me as any).nearbyAlerts !== false}
          onChange={(on) => update.mutate({ updates: { nearby_alerts: on } }, { onError: (e) => toast(friendlyError(e, t("Couldn't save. Try again.")), "error") })} />
      </MenuGroup>
    </div>
  );
}
