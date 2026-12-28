import { useState } from "react";
import Icon from "./Icon";
import { MenuGroup } from "./Menu";
import Sheet from "./Sheet";
import { t } from "./i18n";

/** Ways home in Marseille. No bus times: they change, and rtm.fr has them. */
const WAYS = [
  { icon: "taxi", label: "Call a taxi", sub: "Taxi Radio Marseille, 24/7 · 04 91 02 20 20", href: "tel:+33491022020" },
  { icon: "car-side", label: "Uber", sub: "Opens the app", href: "https://m.uber.com/ul/?action=setPickup" },
  { icon: "bus", label: "Metro and night buses", sub: "Times on rtm.fr", href: "https://www.rtm.fr" },
];

/** Offered from the first drink, whatever the amount: the app can't tell who's fit to drive, so it never hints at it. */
export default function GetHome() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="get-home" onClick={() => setOpen(true)}><Icon name="taxi" size={15} /> {t("Getting home?")}</button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("Getting home?")}>
        <MenuGroup note={t("If you've had a drink, leave the car where it is.")}>
          {WAYS.map((w) => (
            <li key={w.href}>
              <a className="menu-row" href={w.href} {...(w.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                <span className="menu-icon" aria-hidden="true"><Icon name={w.icon} size={16} /></span>
                <span className="menu-text"><span className="menu-label">{t(w.label)}</span><span className="menu-sub">{t(w.sub)}</span></span>
              </a>
            </li>
          ))}
        </MenuGroup>
      </Sheet>
    </>
  );
}
