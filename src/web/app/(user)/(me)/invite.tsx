import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, m } from "@/lib/convex";
import { useMe } from "@/api/me";
import BigButton from "../../../ui/BigButton";
import Icon from "../../../ui/Icon";
import QRCode from "../../../ui/QRCode";
import { qrPng } from "../../../ui/qrSvg";
import { ErrorNotice, Loading } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { friendlyError } from "../../../ui/errors";
import { t } from "../../../ui/i18n";

const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"[b % 56]).join("");

/** A QR code and link to your profile. Its code is your yes in advance: whoever opens it and accepts is a buddy. */
export default function Invite() {
  const { data: me } = useMe();
  const { data: code, error, refetch } = useQuery({ queryKey: ["invite-code"], queryFn: () => m(api.people.inviteCode, { fresh: fresh() }) as Promise<string>, staleTime: 0 });
  const [renewing, setRenewing] = useState(false);
  const renew = async () => {
    setRenewing(true);
    try {
      await m(api.people.inviteCode, { fresh: fresh(), renew: true });
      await refetch(); // not setQueryData: that isn't kept on the phone, and the old link would be back next time
      toast(t("New link made. The old ones no longer make you buddies."));
    } catch (e) { toast(friendlyError(e, t("Couldn't save. Try again.")), "error"); }
    setRenewing(false);
  };
  if (error && !code) return <div className="page"><ErrorNotice error={error} retry={() => refetch()} /></div>;
  if (!me || !code) return <Loading />;
  const url = `${location.origin}/@${me.username}?ponsh=${code}`;
  const share = async () => {
    try { await navigator.share({ title: "Boilà", text: t("Buddy up with me on Boilà: @%{u}", { u: me.username ?? "" }), url }); } catch { /* closed */ }
  };
  const copy = async () => { await navigator.clipboard.writeText(url); toast(t("Link copied")); };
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
