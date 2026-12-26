import { t } from "../../../../ui/i18n";
import { Link } from "../../../../router";
import Icon from "../../../../ui/Icon";

const GROUPS = [
  { title: "Drinks", links: [["/stats/drinks", "Drinks you've had", "beer-glass-full"], ["/stats/favourite-drinks", "Favourite drinks", "heart"], ["/stats/disliked-drinks", "Disliked drinks", "face-tired"]] },
  { title: "Places", links: [["/stats/locations", "Places you've been", "location-dot"], ["/stats/favourite-locations", "Favourite places", "heart"], ["/stats/disliked-locations", "Disliked places", "face-tired"]] },
];

export default function Stats() {
  return (
    <div className="page page--wide">
      <div className="grid grid--2">
        {GROUPS.map((g) => (
          <section key={g.title} className="stack-sm">
            <h2 className="field-label">{t(g.title)}</h2>
            <ul className="list list--card">
              {g.links.map(([href, label, icon]) => (
                <li key={href}><Link href={href} className="item"><Icon name={icon} /><span className="item-body"><span className="item-title">{t(label)}</span></span><Icon name="angle-right" className="muted" /></Link></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
