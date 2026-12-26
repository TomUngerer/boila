import { useEffect } from "react";
import { formatDistance } from "date-fns";
import { fr } from "date-fns/locale";
import { useMarkNotificationsRead, useNotifications, type Notification } from "@/api/notifications";
import useStrings from "@/constants/strings";
import { Link } from "../../../router";
import Icon from "../../../ui/Icon";
import { Empty, SkeletonList } from "../../../ui/State";
import { t } from "../../../ui/i18n";

/** Who followed you, and who checked in with you. Opening it marks them read. */
export default function Notifications() {
  const { language } = useStrings();
  const { data = [], isPending } = useNotifications();
  const mark = useMarkNotificationsRead();
  const unread = data.some((n) => !n.read);
  useEffect(() => { if (unread && !mark.isPending) mark.mutate(); }, [unread]);

  if (isPending) return <div className="page"><SkeletonList /></div>;
  if (!data.length) return <div className="page"><Empty icon={<Icon name="bell" regular size={28} />} title={t("No notifications yet.")}>{t("When someone buddies up with you, checks in with you or is drinking near you, it'll show here.")}</Empty></div>;
  return (
    <div className="page">
      <ul className="notes">
        {data.map((n) => (
          <li key={n.id} className="note" data-unread={!n.read || undefined}>
            <span className="note-icon" aria-hidden="true"><Icon name={n.kind === "with" ? "user-group" : n.kind === "nearby" ? "location-dot" : "user-plus"} size={16} /></span>
            <p>
              <Body n={n} />
              <span className="note-time"> · {formatDistance(new Date(n.created_at), new Date(), { addSuffix: true, locale: language === "fr" ? fr : undefined })}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Body({ n }: { n: Notification }) {
  if (!n.actor || !n.kind) return <>{n.body}</>;
  const who = <Link href={`/users/${n.actor}`} className="bold">@{n.actor}</Link>;
  if (n.kind === "follow") return <>{who} {t("buddied up with you.")}</>;
  if (n.kind === "nearby") {
    const place = n.place_id ? <Link href={`/locations/${n.place_id}`} className="bold">{n.place}</Link> : <b>{n.place}</b>;
    return <>{who} {t("is having a %{drink} at", { drink: n.drink ?? t("drink") })} {place}, {t("%{m} m from you.", { m: n.metres ?? "" })}</>;
  }
  return <>{who} {t("checked in with you at %{place}.", { place: n.place ?? "" })}</>;
}
