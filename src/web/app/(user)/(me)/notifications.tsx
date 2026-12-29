import { useEffect, type ReactNode } from "react";
import { formatDistance } from "date-fns";
import { fr } from "date-fns/locale";
import { useDeleteNotification, useMarkNotificationsRead, useNotifications, type Notification } from "@/api/notifications";
import useStrings from "@/constants/strings";
import { Link } from "../../../router";
import Icon from "../../../ui/Icon";
import { Cheers, Dancers } from "../../../ui/StepArt";
import { AlertsOffer } from "../../../ui/PhoneAlerts";
import { Empty, SkeletonList } from "../../../ui/State";
import SwipeRow from "../../../ui/SwipeRow";
import { toast } from "../../../ui/toast";
import { friendlyError } from "../../../ui/errors";
import { t } from "../../../ui/i18n";
import { hasPage } from "../../../ui/placePage";

/** Who followed you, and who checked in with you. Opening it marks them read; swipe one to the left to delete it. */
export default function Notifications() {
  const { language } = useStrings();
  const { data = [], isPending } = useNotifications();
  const mark = useMarkNotificationsRead();
  const del = useDeleteNotification();
  const remove = async (id: string) => {
    try { await del.mutateAsync(id); return true; }
    catch (e) { toast(friendlyError(e as Error, t("Couldn't remove it.")), "error"); return false; }
  };
  const unread = data.some((n) => !n.read);
  useEffect(() => { if (unread && !mark.isPending) mark.mutate(); }, [unread]);

  if (isPending) return <div className="page"><SkeletonList /></div>;
  if (!data.length) return <div className="page"><AlertsOffer /><Empty icon={<Icon name="bell" regular size={28} />} title={t("No notifications yet.")}>{t("When someone buddies up with you, checks in with you or is drinking near you, it'll show here.")}</Empty></div>;
  return (
    <div className="page">
      <AlertsOffer />
      <ul className="notes">
        {data.map((n) => (
          <SwipeRow key={n.id} remove={{ label: t("Delete"), name: t("Delete this notification"), icon: "trash", run: () => remove(n.id) }}>
            <Row n={n}>
              <span className="visit-row-time" aria-hidden="true">{n.kind === "nearby" ? <Icon name="location-dot" size={18} /> : n.kind === "with" || n.kind === "invite" ? <Dancers n={2} /> : n.kind === "join" ? <Icon name="person-walking" size={18} /> : n.kind === "review" ? <Icon name="pen" size={18} /> : n.kind === "edit_ok" ? <Icon name="check" size={18} /> : n.kind === "edit_no" ? <Icon name="xmark" size={18} /> : <Cheers />}</span>
              <span className="visit-row-body">
                <span className="note-text"><Body n={n} /></span>
                <span className="muted">{formatDistance(new Date(n.created_at), new Date(), { addSuffix: true, locale: language === "fr" ? fr : undefined })}</span>
              </span>
            </Row>
          </SwipeRow>
        ))}
      </ul>
    </div>
  );
}

/** Opens what it's about: the place, or else the person. */
function Row({ n, children }: { n: Notification; children: ReactNode }) {
  const href = n.kind === "invite" || n.kind === "join" ? "/" : n.kind === "review" ? "/settings/review" : n.drink_id ? `/drinks/${n.drink_id}` : n.kind !== "follow" && n.place_id && hasPage(n.place_id) ? `/places/${n.place_id}` : n.actor ? `/@${n.actor}` : null;
  return href ? <Link href={href} className="visit-row" data-unread={!n.read || undefined}>{children}</Link> : <div className="visit-row" data-unread={!n.read || undefined}>{children}</div>;
}

function Body({ n }: { n: Notification }) {
  if (n.kind === "edit_ok") return <>{t("Your change is live, thanks:")} <b>{n.place}</b></>;
  if (n.kind === "edit_no") return <>{t("Your change wasn't kept:")} <b>{n.place}</b>{n.reason ? <>. {n.reason}</> : null}</>;
  if (!n.actor || !n.kind) return <>{n.body}</>;
  const who = <b>@{n.actor}</b>;
  if (n.kind === "follow") return <>{who} {t("wants to buddy up with you.")}</>;
  if (n.kind === "buddies") return <>{who} {t("and you are buddies!")}</>;
  if (n.kind === "cheers") return <>{who} {t("says cheers!")}</>;
  if (n.kind === "cheers_back") return <>{who} {t("says cheers back!")}</>;
  if (n.kind === "join") return <>{who} {t("is on the way to")} <b>{n.place}</b></>;
  if (n.kind === "invite") return <>{who} {t("wants you at")} <b>{n.place}</b></>;
  if (n.kind === "review") return <>{who} {t("suggested a change to")} <b>{n.place}</b></>;
  if (n.kind === "nearby") return <>{who} {t("is having a %{drink} at", { drink: n.drink ?? t("drink") })} <b>{n.place}</b>, {t("%{m} m from you.", { m: n.metres ?? "" })}</>;
  return <>{who} {t("checked in with you at %{place}.", { place: n.place ?? "" })}</>;
}
