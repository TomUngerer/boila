import { useMemo } from "react";
import { useMe } from "@/api/me";
import BigButton from "../../../ui/BigButton";
import Icon from "../../../ui/Icon";
import QRCode from "../../../ui/QRCode";
import { qrSvg } from "../../../ui/qrSvg";
import { Loading } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";

const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"[b % 56]).join("");

/** A QR code and link that open your profile, so friends can follow you. */
export default function Invite() {
  const { data: me } = useMe();
  const url = useMemo(() => (me?.username ? `${location.origin}/users/${me.username}?ponsh=${code()}` : ""), [me?.username]);
  if (!me) return <Loading />;
  const share = async () => {
    try { await navigator.share({ title: "Boilà", text: t("Buddy up with me on Boilà: @%{u}", { u: me.username ?? "" }), url }); } catch { /* closed */ }
  };
  const copy = async () => { await navigator.clipboard.writeText(url); toast(t("Link copied")); };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([qrSvg(url)], { type: "image/svg+xml" }));
    a.download = `boila-${me.username}.svg`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="page invite">
      <div className="qr-card">
        <QRCode value={url} label={t("QR code for @%{u}'s profile", { u: me.username ?? "" })} />
        <p className="invite-name">@{me.username}</p>
      </div>
      <p className="muted">{t("Friends scan this to open your profile and follow you.")}</p>
      <div className="invite-more">
        <BigButton tone="grey" onClick={copy}><Icon name="link" size={15} /> {t("Copy link")}</BigButton>
        <BigButton tone="grey" onClick={download}><Icon name="download" size={15} /> {t("Download")}</BigButton>
      </div>
      {"share" in navigator ? (
        <div className="flow-foot step-foot invite-foot">
          <BigButton onClick={share}><Icon name="share-nodes" size={17} /> {t("Share")}</BigButton>
        </div>
      ) : null}
    </div>
  );
}
