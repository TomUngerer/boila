import { t } from "../../../../ui/i18n";
import { MenuGroup, MenuRow } from "../../../../ui/Menu";

const GROUPS = [
  { title: "Drinks", links: [["/stats/drinks", "Drinks you've had", "beer-glass-full"], ["/stats/favourite-drinks", "Favourite drinks", "heart"], ["/stats/disliked-drinks", "Disliked drinks", "face-tired"]] },
  { title: "Places", links: [["/stats/locations", "Places you've been", "location-dot"], ["/stats/favourite-locations", "Favourite places", "heart"], ["/stats/disliked-locations", "Disliked places", "face-tired"]] },
];

export default function Stats() {
  return (
    <div className="page page--wide">
      <div className="grid grid--2 menu-page">
        {GROUPS.map((g) => (
          <MenuGroup key={g.title} title={t(g.title)}>
            {g.links.map(([href, label, icon]) => <MenuRow key={href} href={href} icon={icon} label={t(label)} />)}
          </MenuGroup>
        ))}
      </div>
    </div>
  );
}
