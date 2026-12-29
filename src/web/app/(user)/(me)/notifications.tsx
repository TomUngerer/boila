import { useEffect, type ReactNode } from "react";
import { formatDistance } from "date-fns";
import { fr } from "date-fns/locale";
import { useDeleteNotification, useMarkNotificationsRead, useNotifications, useReadNotification, useSeeNotifications, type Notification } from "@/api/notifications";
import useStrings from "@/constants/strings";
import { Link } from "../../../router";
import Cap from "../../../ui/Cap";
import Icon from "../../../ui/Icon";
import { Cheers, Dancers } from "../../../ui/StepArt";
import { AlertsOffer } from "../../../ui/PhoneAlerts";
import PressButton from "../../../ui/PressButton";
import { Empty, Section, SkeletonList } from "../../../ui/State";
import SwipeRow from "../../../ui/SwipeRow";
import { toast } from "../../../ui/toast";
import { friendlyError } from "../../../ui/errors";
import { t } from "../../../ui/i18n";
import { hasPage, notAPlace } from "../../../ui/placePage";

/** What happened: what you haven't opened yet, then the rest. Swipe one to the left to delete it. */
export default function Notifications() {
  const { language } = useStrings();
  const { data = [], isPending } = useNotifications();
  const see = useSeeNotifications();
  const markAll = useMarkNotificationsRead();
  const read = useReadNotification();
  const del = useDeleteNotification();
  const remove = async (id: string) => {
    try { await del.mutateAsync(id); return true; }
    catch (e) { toast(friendlyError(e as Error, t("Couldn't remove it.")), "error"); return false; }
  };
  const fresh = data.some((n) => !n.read && !n.seen);
  useEffect(() => { if (fresh && !see.isPending) see.mutate(); }, [fresh]);

  if (isPending) return <div className="page"><SkeletonList /></div>;
  if (!data.length) return <div className="page"><AlertsOffer /><Empty icon={<Icon name="bell" regular size={28} />} title={t("No notifications yet.")}>{t("When someone adds you as a mate, checks in with you or logs a drink nearby, you'll see it here.")}</Empty></div>;
  const list = (some: Notification[]) => (
      <ul className="notes" data-read={some[0].read || undefined}>
        {some.map((n) => (
          <SwipeRow key={n.id} remove={{ label: t("Delete"), name: t("Delete this notification"), icon: "trash", run: () => remove(n.id) }}>
            <Row n={n} onOpen={() => { if (!n.read) read.mutate(n.id); }}>
              <span className="visit-row-time" aria-hidden="true">{n.cap ? <Cap colour={n.cap} print={n.cap_for ?? "place"} size={38} /> : n.kind === "nearby" ? <Icon name="location-dot" size={18} /> : n.kind === "with" || n.kind === "invite" ? <Dancers n={2} /> : n.kind === "join" ? <Icon name="person-walking" size={18} /> : n.kind === "review" ? <Icon name="pen" size={18} /> : n.kind === "edit_ok" ? <Icon name="check" size={18} /> : n.kind === "edit_no" ? <Icon name="xmark" size={18} /> : <Cheers />}</span>
              <span className="visit-row-body">
                <span className="note-text"><Body n={n} /></span>
                <span className="muted">{formatDistance(new Date(n.created_at), new Date(), { addSuffix: true, locale: language === "fr" ? fr : undefined })}</span>
              </span>
            </Row>
          </SwipeRow>
        ))}
      </ul>
  );
  const unread = data.filter((n) => !n.read), done = data.filter((n) => n.read);
  return (
    <div className="page slab">
      <AlertsOffer />
      {unread.length ? <Section title={t("Unread")} link={<button type="button" className="section-link" disabled={markAll.isPending} onClick={() => markAll.mutate()}>{t("Mark all as read")}</button>}>{list(unread)}</Section> : null}
      {done.length ? <Section title={t("Read")}>{list(done)}</Section> : null}
    </div>
  );
}

/** Opens what it's about: the place, or else the person. With neither, a tap marks it read. */
function Row({ n, onOpen, children }: { n: Notification; onOpen: () => void; children: ReactNode }) {
  const href = n.kind === "invite" || n.kind === "join" ? "/" : n.kind === "review" ? "/settings/review" : n.drink_id ? `/drinks/${n.drink_id}` : n.kind !== "follow" && n.place_id && hasPage(n.place_id) ? `/places/${n.place_id}` : n.actor ? `/@${n.actor}` : null;
  if (href) return <Link href={href} className="visit-row" data-unread={!n.read || undefined} onClick={onOpen}>{children}</Link>;
  return n.read ? <div className="visit-row">{children}</div> : <PressButton className="visit-row" data-unread onClick={onOpen}>{children}</PressButton>;
}

function Body({ n }: { n: Notification }) {
  if (n.kind === "edit_ok") return <>{t("Your change is live, thanks:")} <b>{n.place}</b></>;
  if (n.kind === "cap") return <>{t(n.cap_for === "menu" ? "You earned a bottle cap. Thanks for saying what they serve:" : "You earned a bottle cap. Thanks for adding:")} <b>{n.place}</b></>;
  if (n.kind === "edit_no") return <>{t("Your change wasn't kept:")} <b>{n.place}</b>{n.reason ? <>. {n.reason}</> : null}</>;
  if (!n.actor || !n.kind) return <>{n.body}</>;
  const who = <b>@{n.actor}</b>;
  if (n.kind === "follow") return <>{who} {t("wants to add you as a mate.")}</>;
  if (n.kind === "buddies") return <>{who} {t("and you are now mates!")}</>;
  if (n.kind === "cheers") return <>{who} {t("says cheers!")}</>;
  if (n.kind === "cheers_back") return <>{who} {t("says cheers back!")}</>;
  if (n.kind === "join") return <>{who} {t("is on the way to")} <b>{n.place}</b></>;
  if (n.kind === "invite") return <>{who} {t("wants you at")} <b>{n.place}</b></>;
  if (n.kind === "review") return <>{who} {t("suggested a change to")} <b>{n.place}</b></>;
  if (n.kind === "nearby") return <>{who} {t("is having a %{drink} at", { drink: n.drink ?? t("drink") })} <b>{n.place}</b>, {t("%{m} m from you.", { m: n.metres ?? "" })}</>;
  const special = n.place_id ? notAPlace(n.place_id) : null;
  return <>{who} {special ? t("checked in with you %{where}.", { where: special }) : t("checked in with you at %{place}.", { place: n.place ?? "" })}</>;
}
