import PlaceMap from "../../../../../ui/PlaceMap";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "@/api/locations";
import { useLocationHappyHours, useLocationOpeningHours } from "@/api/locations/location_hours";
import { useNearbyLocationsByLocation } from "@/api/locations/nearby_locations";
import { useRecentActivityByPlace } from "@/api/visits";
import { PlaceCard } from "../../../../../ui/ExploreMap";
import { useDrinkListByLocation } from "@/api/drinks/drinks_by_location";
import { useVisitListByLocation } from "@/api/visits/visits_by_location";
import { useUserVisitCurrent } from "@/api/visits";
import { useIsLocationFavourited, useToggleUserFavouriteLocation } from "@/api/favourites/locations";
import { useIsLocationDisliked, useToggleUserDislikedLocation } from "@/api/dislikes/locations";
import { useIsAdmin } from "@/api/me";
import { convertMetersToKilometers } from "@/helpers/convertMetersToKilometers";
import formatOpeningDays from "@/helpers/formatOpeningDays";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen, useLocalSearchParams } from "../../../../../router";
import Avatar from "../../../../../ui/Avatar";
import Button from "../../../../../ui/Button";
import Icon from "../../../../../ui/Icon";
import { Activity, Amenities, Card, Hero, HeroAction, Stats } from "../../../../../ui/detail";
import { Empty, Loading } from "../../../../../ui/State";
import { toast } from "../../../../../ui/toast";
import { t } from "../../../../../ui/i18n";

const time = (t: string) => format(new Date(`1991-06-09T${t}`), "HH:mm");

/** A place: where it is, when it's open, what people drink there. */
export default function LocationPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const num = Number(id);
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: location, isPending, isError } = useLocation(num);
  const { data: visits = [] } = useVisitListByLocation(num);
  const { isFavourited, isLoading: favBusy } = useIsLocationFavourited(num);
  const { isDisliked, isLoading: disBusy } = useIsLocationDisliked(num);
  const { data: isAdmin } = useIsAdmin();
  const { data: current } = useUserVisitCurrent(userId);
  const hereNow = current?.location && String(current.location.id) === String(num);
  const fav = useToggleUserFavouriteLocation();
  const dis = useToggleUserDislikedLocation();

  if (isError) return <><Screen options={{ title: t("Place") }} /><div className="page"><Empty title={t("This place doesn't exist any more.")} action={<Link href="/explore?tab=locations" className="btn btn--small">{t("Explore places")}</Link>} /></div></>;

  const checkIn = () => {
    queryClient.setQueryData(["selected", "date"], new Date().toString());
    queryClient.setQueryData(["selected", "location"], { id: location!.id, name: location!.name });
    queryClient.setQueryData(["selected", "users"], []);
    queryClient.setQueryData(["selected", "visit_drinks"], []);
    router.push("/add-location");
  };
  const edit = () => {
    queryClient.setQueryData(["selected", "location_type"], location?.type || null);
    router.push(`/locations/${id}/edit`);
  };
  const copyWifi = async () => {
    try {
      await navigator.clipboard.writeText(location!.wifi ?? "");
      toast(t("Wifi password copied"));
    } catch {
      toast(`${t("Couldn't copy. The password is")} ${location!.wifi}`);
    }
  };
  const people = new Set(visits.map((v: any) => v.visit?.user?.user_id)).size;
  const mine = visits.filter((v: any) => v.visit?.user?.user_id === userId).length;
  const lat = Number(location?.latitude);
  const lng = Number(location?.longitude);

  return (
    <>
      <Screen options={{ headerShown: false, title: location?.name ?? t("Place") }} />
      <Hero
        src="/assets/images/location_hero.webp"
        media={Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? <PlaceMap lat={lat} lng={lng} label={location?.name ?? "the place"} /> : undefined}
        actions={location ? (
          <>
            {!isDisliked ? <HeroAction icon="heart" text={t("Like")} label={t(isFavourited ? "Remove from favourites" : "Add to favourites")} pressed={isFavourited} tone="red" disabled={favBusy || fav.isPending} onClick={() => fav.mutate({ locationId: num, isFavourite: isFavourited } as any)} /> : null}
            {!isFavourited ? <HeroAction icon="face-meh" text={t("Not for me")} label={t(isDisliked ? "Undo not for me" : "Not for me")} pressed={isDisliked} tone="tint" disabled={disBusy || dis.isPending} onClick={() => dis.mutate({ locationId: num, isDisliked })} /> : null}
            {isAdmin ? <HeroAction icon="pen" label={t("Edit place")} onClick={edit} /> : null}
          </>
        ) : null}
      />
      {isPending || !location ? <Loading /> : (
        <div className="page page--wide detail">
          <header className="detail-head">
            <h1 className="detail-title">{location.name}</h1>
            <ul className="row-wrap detail-facts">
              {location.type?.name ? <li className="badge">{location.type.name}</li> : null}
            </ul>
            {hereNow ? <p className="here-now" id="here-now"><Icon name="location-dot" size={14} /> {t("You're here")}</p> : null}
            <p className="detail-sub">{location.address}</p>
            {location.wifi ? (
              <button type="button" className="link-row" onClick={copyWifi}>
                <Icon name="wifi" /> {getString("location.wifi")} <b>{location.wifi}</b> <span className="small muted">{t("Copy")}</span>
              </button>
            ) : null}
            <div className="row" style={{ marginTop: 4 }}>
              {hereNow ? (
                <Button onClick={() => router.push("/add-drink")} aria-describedby="here-now"><Icon name="beer-glass-full" /> {t("Add a drink")}</Button>
              ) : (
                <Button onClick={checkIn}>{getString("location.check_in")}</Button>
              )}
              {location.website ? <a className="icon-btn icon-btn--filled" href={location.website} target="_blank" rel="noreferrer" aria-label={t("Website")}><Icon name="globe" /></a> : null}
              {(location as any).phone ? <a className="icon-btn icon-btn--filled" href={`tel:${(location as any).phone}`} aria-label={t("Call %{n}", { n: (location as any).phone })}><Icon name="phone" /></a> : null}
              {location.instagram ? <a className="icon-btn icon-btn--filled" href={`https://instagram.com/${location.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon name="instagram" brand /></a> : null}
              {lat && lng ? <a className="icon-btn icon-btn--filled" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`} target="_blank" rel="noreferrer" aria-label={t("Open in a map")}><Icon name="map-location-dot" /></a> : null}
            </div>
          </header>

          <div className="split">
            <div className="stack">
              {visits.length ? (
                <Stats items={[
                  { icon: <Icon name="calendar-check" />, label: getString("location.total_visits"), value: visits.length },
                  { icon: <Icon name="users" />, label: getString("location.unique_visitors"), value: people },
                  { icon: userId ? <Avatar userId={userId} size={36} /> : null, label: getString("location.your_visits"), value: mine },
                ]} />
              ) : null}
              {location.attributes?.length ? <Amenities ids={location.attributes} /> : null}
              <Drinks locationId={num} />
              <Nearby locationId={num} />
              <Recent visits={visits} />
            </div>
            <aside className="stack">
              <Hours locationId={num} kind="opening" />
              <Hours locationId={num} kind="happy" />
            </aside>
          </div>
        </div>
      )}
    </>
  );
}

function Hours({ locationId, kind }: { locationId: number; kind: "opening" | "happy" }) {
  const { getString } = useStrings();
  const opening = useLocationOpeningHours(locationId as any);
  const happy = useLocationHappyHours(locationId as any);
  const rows = [...((kind === "opening" ? opening.data : happy.data) ?? [])].sort((a: any, b: any) => Math.min(...a.days) - Math.min(...b.days));
  if (!rows.length) return null;
  return (
    <Card title={getString(kind === "opening" ? "location.opening_hours" : "location.happy_hours")} icon={<Icon name={kind === "opening" ? "clock" : "champagne-glasses"} regular={kind === "opening"} />}>
      <dl className="hours">
        {rows.map((h: any) => (
          <div key={h.id}><dt>{formatOpeningDays(h.days)}</dt><dd>{time(h.open_time)} – {time(h.close_time)}</dd></div>
        ))}
      </dl>
    </Card>
  );
}

function Drinks({ locationId }: { locationId: number }) {
  const { getString } = useStrings();
  const { data = [] } = useDrinkListByLocation(locationId);
  if (!data.length) return null;
  return (
    <Card title={getString("location.beers_logged")} icon={<Icon name="beer-glass-full" />}>
      <ol className="found-at">
        {data.map((d: any) => <li key={d.id}><Link href={`/drinks/${d.id}`} className="bold">{d.name}</Link>{d.brewery && String(d.brewery).toLowerCase() !== String(d.name).toLowerCase() ? <span className="muted"> · {d.brewery}</span> : null}</li>)}
      </ol>
    </Card>
  );
}

function Nearby({ locationId }: { locationId: number }) {
  const { getString } = useStrings();
  const { data = [] } = useNearbyLocationsByLocation(locationId, 5);
  const { data: activity = [] } = useRecentActivityByPlace();
  const lastAt = new Map(activity.map((x) => [x.location_id, x]));
  if (!data.length) return null;
  // The same cards as the Explore map, in a row you swipe.
  return (
    <section className="place-strip-wrap" aria-labelledby="nearby-title">
      <h2 className="card-title" id="nearby-title"><Icon name="location-dot" />{getString("location.nearby_places")}</h2>
      <ul className="place-strip">
        {(data as any[]).map((l) => <li key={l.id} className="map-card-li"><PlaceCard place={l} activity={lastAt.get(Number(l.id))} /></li>)}
      </ul>
    </section>
  );
}

function Recent({ visits }: { visits: any[] }) {
  const { getString } = useStrings();
  const recent = visits.slice(0, 8);
  return (
    <Card title={getString("location.recent_activities.title")}>
      {recent.length ? <ul className="list list--divided">{recent.map((v) => <Activity key={v.id} log={{ ...v, visit: { ...v.visit, location: null } }} showDrink />)}</ul> : <p className="muted">{getString("location.recent_activities.empty")}</p>}
    </Card>
  );
}
