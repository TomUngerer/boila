import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Link } from "../../../../router";
import Button from "../../../../ui/Button";
import Icon from "../../../../ui/Icon";
import Sheet from "../../../../ui/Sheet";
import { t } from "../../../../ui/i18n";

const LINKS = [
  { href: "/settings/profile", label: "My profile", icon: "user" },
  { href: "/settings/account", label: "My account", icon: "gear" },
  { href: "/settings/preferences", label: "Preferences", icon: "sliders" },
  { href: "/update-password", label: "Change password", icon: "key" },
  { href: "/groups", label: "Friend groups", icon: "users" },
  { href: "/settings/privacy-policy", label: "Privacy policy", icon: "shield-halved" },
  { href: "/settings/terms-and-conditions", label: "Terms and conditions", icon: "file-lines" },
];

export default function Settings() {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    await supabase.auth.signOut();
    location.assign("/sign-in");
  };
  return (
    <div className="page stack">
      <ul className="list list--card">
        {LINKS.map((l) => (
          <li key={l.href}><Link href={l.href} className="item"><Icon name={l.icon} /><span className="item-body"><span className="item-title">{t(l.label)}</span></span><Icon name="angle-right" className="muted" /></Link></li>
        ))}
      </ul>
      <Button variant="light" block onClick={() => setConfirm(true)}><Icon name="arrow-right-from-bracket" size={14} /> {t("Sign out")}</Button>
      <p className="center small muted">Boilà · Marseille</p>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={t("Sign out?")}>
        <p>{t("You'll need your email and password to get back in.")}</p>
        <div className="btn-row">
          <Button variant="light" onClick={() => setConfirm(false)}>{t("Cancel")}</Button>
          <Button loading={busy} onClick={signOut}>{t("Sign out")}</Button>
        </div>
      </Sheet>
    </div>
  );
}
