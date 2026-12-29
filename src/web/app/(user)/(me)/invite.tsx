import { useState } from "react";
import { api, m } from "@/lib/convex";
import BigButton from "../../../ui/BigButton";
import Icon from "../../../ui/Icon";
import QRCode from "../../../ui/QRCode";
import { qrPng } from "../../../ui/qrSvg";
import { ErrorNotice, Loading } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { friendlyError } from "../../../ui/errors";
import { t } from "../../../ui/i18n";
import { freshCode, useInviteLink } from "../../../ui/inviteLink";

/** A QR code and link to your profile. Its code is your yes in advance: whoever opens it and accepts is a buddy. */
export default function Invite() {
  const { me, url, error, refetch, share, copy } = useInviteLink();
  const [renewing, setRenewing] = useState(false);
  const renew = async () => {
    setRenewing(true);
    try {
      await m(api.people.inviteCode, { fresh: freshCode(), renew: true });
      await refetch(); // not setQueryData: that isn't kept on the phone, and the old link would be back next time
      toast(t("New link made. The old ones no longer make you buddies."));
    } catch (e) { toast(friendlyError(e, t("Couldn't save. Try again.")), "error"); }
    setRenewing(false);
  };
  if (error && !url) return <div className="page"><ErrorNotice error={error} retry={() => refetch()} /></div>;
  if (!me || !url) return <Loading />;
  const download = async () => {
    try {
      const a = document.createElement("a");
      a.href = await qrPng(url);
      a.download = `boila-${me.username}.png`;
      a.click();
    } catch (e) { toast(friendlyError(e, t("Couldn't save. Try again.")), "error"); }
  };
  return (
    <div className="page invite">
      <div className="qr-card">
        <QRCode value={url} label={t("QR code for @%{u}'s profile", { u: me.username ?? "" })} />
        <p className="invite-name">@{me.username}</p>
      </div>
      <p className="muted">{t("Friends open this to become your buddy. Buddies see where you're out: share it with people you know.")}</p>
      <div className="invite-more">
        <BigButton tone="grey" onClick={copy}><Icon name="link" size={15} /> {t("Copy link")}</BigButton>
        <BigButton tone="grey" onClick={download}><Icon name="download" size={15} /> {t("Download")}</BigButton>
      </div>
      <button type="button" className="step-cancel" disabled={renewing} onClick={renew}>{t("make a new link")}</button>
      {"share" in navigator ? (
        <div className="flow-foot step-foot invite-foot">
          <BigButton onClick={share}><Icon name="share-nodes" size={17} /> {t("Share")}</BigButton>
        </div>
      ) : null}
    </div>
  );
}
