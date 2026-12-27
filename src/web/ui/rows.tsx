import { nf, abv } from "./i18n";
/** The app's list rows: drinks, places, people. Pass `href` or `onClick` to make one tappable. */
import type { ReactNode } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { useFriendRelationship } from "@/api/friends";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link } from "../router";
import Avatar from "./Avatar";
import Icon from "./Icon";
import Button from "./Button";
import PressButton from "./PressButton";
import { drinkIcon } from "./drinkIcon";

/** `press`: the row sinks and springs back before acting (the pickers). */
type Act = { href?: string; onClick?: () => void; end?: ReactNode; selected?: boolean; press?: boolean };

/** `meta`: a short value on the right of the row (a strength, a distance), as a pill. */
export function Row({ media, title, sub, extra, meta, href, onClick, end, selected, press }: Act & { media: ReactNode; title: ReactNode; sub?: ReactNode; extra?: ReactNode; meta?: ReactNode }) {
  const body = (
    <>
      {media}
      <span className="item-body">
        <span className="item-title">{title}</span>
        {sub ? <span className="item-sub">{sub}</span> : null}
        {extra ? <span className="item-sub">{extra}</span> : null}
      </span>
      {meta ? <span className="item-meta">{meta}</span> : null}
    </>
  );
  // A row with its own button (follow…) can't be one big link: keep them side by side.
  if (end && (href || onClick)) {
    return (
      <div className="item item--split">
        {href ? <Link href={href} className="item-main">{body}</Link> : <button type="button" className="item-main" onClick={onClick} aria-pressed={selected}>{body}</button>}
        <span className="item-end">{end}</span>
      </div>
    );
  }
  if (href) return <Link href={href} className="item">{body}</Link>;
  if (onClick && press) return <PressButton className="item" onClick={onClick} aria-pressed={selected}>{body}{end}</PressButton>;
  if (onClick) return <button type="button" className="item" onClick={onClick} aria-pressed={selected}>{body}{end}</button>;
  return <div className="item">{body}{end ? <span className="item-end">{end}</span> : null}</div>;
}

const round = (icon: ReactNode) => <span className="item-media item-media--round">{icon}</span>;
/** A rounded tile for a kind of thing (a drink, a type of place), quieter than the round black disc. */
const tile = (icon: ReactNode) => <span className="item-media item-media--tile">{icon}</span>;

/** One glyph per type of place (English or French names). */
function placeIcon(type: string | undefined) {
  const s = String(type ?? "").toLowerCase();
  if (/wine|vin|cave/.test(s)) return "wine-glass-full";
  if (/brew|brasserie artisanale|microbrasserie/.test(s)) return "keg";
  if (/craft|artisan/.test(s)) return "beer-glass";
  if (/pub/.test(s)) return "beer-glass-full";
  if (/club/.test(s)) return "music";
  if (/caf/.test(s)) return "mug-hot";
  if (/restau/.test(s)) return "utensils";
  return "martini-glass-citrus";
}

function distance(m: number) {
  return m <= 500 ? `${Math.round(m)} m` : `${nf(m / 1000)} km`;
}

export function LocationRow({ location, ...act }: Act & { location: any }) {
  if (!location) return null;
  const special = location.id === LOCATION_HOME_ID || location.id === LOCATION_AWAY_ID;
  const icon = location.id === LOCATION_HOME_ID ? "house" : location.id === LOCATION_AWAY_ID ? "plane" : "location-dot";
  if (special) return <Row {...act} media={round(<Icon name={icon} size={20} />)} title={location.name} />;
  return (
    <Row
      {...act}
      media={tile(<Icon name={placeIcon(location.type?.name)} size={18} />)}
      title={location.name}
      sub={[location.type?.name, location.address].filter(Boolean).join(" · ") || undefined}
      meta={location.distance ? distance(location.distance) : undefined}
    />
  );
}

export function DrinkRow({ drink, ...act }: Act & { drink: any }) {
  if (!drink) return null;
  const icon = drinkIcon(drink);
  const info = [drink.subtype?.name, drink.type?.name && drink.type?.name !== drink.subtype?.name ? drink.type.name : null].filter(Boolean).join(" · ");
  return (
    <Row
      {...act}
      media={tile(<Icon name={icon} size={22} />)}
      title={drink.name}
      sub={[drink.brewery && String(drink.brewery).toLowerCase() !== String(drink.name).toLowerCase() ? drink.brewery : null, info].filter(Boolean).join(" · ") || undefined}
      meta={drink.alcohol_percentage ? abv(drink.alcohol_percentage) : undefined}
    />
  );
}

export function UserRow({ user, follow = true, ...act }: Act & { user: any; follow?: boolean }) {
  if (!user) return null;
  return (
    <Row
      {...act}
      end={act.end ?? (follow ? <FollowButton userId={user.user_id} size="small" /> : undefined)}
      media={<Avatar userId={user.user_id} size={48} />}
      title={user.username}
      sub={[user.f_name, user.l_name].filter(Boolean).join(" ")}
    />
  );
}

/** Follow / Following / Follow back. */
export function FollowButton({ userId: friendId, size = "large" }: { userId: string; size?: "small" | "large" }) {
  const { userId } = useAuth();
  const { getString, language } = useStrings();
  const { isFriend, followsMe, isLoading, toggleFriendship, error } = useFriendRelationship(friendId);
  if (error || userId === friendId) return null;
  const label = isFriend ? getString("user.following") : followsMe ? getString("user.follow_back") : getString("user.follow");
  return (
    <span className="stack-sm" style={{ alignItems: "center" }}>
      <Button size={size} variant={isFriend ? "light" : "default"} loading={isLoading} onClick={toggleFriendship} aria-pressed={!!isFriend}>
        {label}
        {size === "large" ? <Icon name={isFriend ? "check" : "user-plus"} size={14} /> : null}
      </Button>
      {size === "large" && isFriend?.created_at ? (
        <span className="tiny muted">
          {getString("user.following_since")} {format(new Date(isFriend.created_at), "PPP", { locale: language === "fr" ? fr : undefined })}
        </span>
      ) : null}
    </span>
  );
}
