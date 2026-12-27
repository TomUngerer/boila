import PlaceMap from "../../../../../ui/PlaceMap";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "@/api/locations";
import { useLocationHappyHours, useLocationOpeningHours } from "@/api/locations/location_hours";
import { useNearbyLocationsByLocation } from "@/api/locations/nearby_locations";
import { useDrinkListByLocation } from "@/api/drinks/drinks_by_location";
import { useVisitListByLocation } from "@/api/visits/visits_by_location";
import { useUserVisitCurrent } from "@/api/visits";
import { useIsLocationFavourited, useToggleUserFavouriteLocation } from "@/api/favourites/locations";
import { useIsLocationDisliked, useToggleUserDislikedLocation } from "@/api/dislikes/locations";
import { useIsLocationBeen, useToggleUserBeenLocation } from "@/api/been/locations";
import { useIsAdmin } from "@/api/me";
import formatOpeningDays from "@/helpers/formatOpeningDays";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen, useLocalSearchParams } from "../../../../../router";
import Avatar from "../../../../../ui/Avatar";
import BigButton from "../../../../../ui/BigButton";
import Icon from "../../../../../ui/Icon";
import { Amenities, Card, DetailTop, HeroAction, RoundAction, Stats } from "../../../../../ui/detail";
import { openNow } from "../../../../../ui/openNow";
import { placeIcon } from "../../../../../ui/placeIcon";
import { mapsUrl } from "../../../../../ui/mapsUrl";
import { DrinkRow, ActivityRow, LocationRow } from "../../../../../ui/rows";
import { Empty, Loading, Section } from "../../../../../ui/State";
import { toast } from "../../../../../ui/toast";
import { t } from "../../../../../ui/i18n";

const time = (hhmm: string) => format(new Date(`1991-06-09T${hhmm}`), "HH:mm");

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
  const { isBeen, hasVisited, isLoading: beenBusy } = useIsLocationBeen(num);
  const been = useToggleUserBeenLocation();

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
  // Visits, not drinks: four pints in one evening is one visit.
  const mine = new Set(visits.filter((v: any) => v.visit?.user?.user_id === userId).map((v: any) => v.visit?.id)).size;
  const lat = Number(location?.latitude);
  const lng = Number(location?.longitude);

  return (
    <>
      <Screen options={{ headerShown: false, title: location?.name ?? t("Place") }} />
      <DetailTop
        media={Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? <PlaceMap lat={lat} lng={lng} label={location?.name ?? "the place"} /> : undefined}
        medal={location ? <Icon name={placeIcon(location.type?.name)} size={46} /> : null}
        left={location ? <RoundAction icon="heart" text={t("Like")} label={t(isFavourited ? "Remove from favourites" : "Add to favourites")} pressed={isFavourited} tone="red" disabled={isDisliked || favBusy || fav.isPending} onClick={() => fav.mutate({ locationId: num, isFavourite: isFavourited } as any)} /> : null}
        right={location ? <RoundAction icon="face-meh" text={t("Not for me")} label={t(isDisliked ? "Undo not for me" : "Not for me")} pressed={isDisliked} tone="tint" disabled={isFavourited || disBusy || dis.isPending} onClick={() => dis.mutate({ locationId: num, isDisliked })} /> : null}
        actions={location ? (
          <>
            {/* Been here: on by itself once you've checked in; tick it for places from before the app. */}
            <HeroAction icon="check" label={t(hasVisited ? "You've checked in here" : isBeen ? "Untick: not been here" : "Tick: I've been here")} pressed={hasVisited || isBeen} tone="green"
              disabled={beenBusy || been.isPending}
              onClick={() => (hasVisited ? toast(t("You've checked in here, so it counts as been.")) : been.mutate({ locationId: num, isBeen }))} />
            {isAdmin ? <HeroAction icon="pen" label={t("Edit place")} onClick={edit} /> : null}
          </>
        ) : null}
      />
      {isPending || !location ? <Loading /> : (
        <div className="page page--wide place picker slab">
          <header className="place-head">
            <h1 className="me-name">{location.name}</h1>
            <p className="me-facts">{location.type?.name ? <span>{location.type.name}</span> : null}<OpenNow locationId={num} /></p>
            {hereNow ? <p className="here-now" id="here-now"><Icon name="location-dot" size={14} /> {t("You're here")}</p> : null}
            {location.address ? <p className="me-user">{[location.address, [location.postcode, location.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</p> : null}
          </header>
          {hereNow ? <BigButton className="place-go" onClick={() => router.push("/add-drink")}>{t("Add a drink")}</BigButton> : <BigButton className="place-go" onClick={checkIn}>{getString("location.check_in")}</BigButton>}
          {location.website || (location as any).phone || location.instagram || location.wifi || (lat && lng) ? (
            <div className="btn-row place-links">
              {lat && lng ? <a className="btn btn--light btn--small" href={mapsUrl(location.name, lat, lng)} target="_blank" rel="noreferrer" aria-label={t("Open in a map")}><Icon name="map-location-dot" size={14} /> {t("Map")}</a> : null}
              {(location as any).phone ? <a className="btn btn--light btn--small" href={`tel:${(location as any).phone}`} aria-label={t("Call %{n}", { n: (location as any).phone })}><Icon name="phone" size={14} /> {t("Call")}</a> : null}
              {location.website ? <a className="btn btn--light btn--small" href={location.website} target="_blank" rel="noreferrer"><Icon name="globe" size={14} /> {t("Website")}</a> : null}
              {location.instagram ? <a className="btn btn--light btn--small" href={`https://instagram.com/${location.instagram}`} target="_blank" rel="noreferrer"><Icon name="instagram" brand size={14} /> Instagram</a> : null}
              {location.wifi ? <button type="button" className="btn btn--light btn--small" onClick={copyWifi} aria-label={`${getString("location.wifi")} ${location.wifi}. ${t("Copy")}`}><Icon name="wifi" size={14} /> {location.wifi}</button> : null}
            </div>
          ) : null}

          <div className="split split--place">
            <div className="stack">
              {visits.length ? (
                <Stats items={[
                  { icon: <Icon name="calendar-check" />, label: getString("location.total_visits"), value: new Set(visits.map((v: any) => v.visit?.id)).size },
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

/** "Open until 23:00", "Closed · opens at 18:00", or nothing when we don't know the hours. */
function OpenNow({ locationId }: { locationId: number }) {
  const { data } = useLocationOpeningHours(locationId as any);
  if (!data?.length) return null;
  const { open, at } = openNow(data as any);
  return <span className="open-now" data-open={open || undefined}>{open ? t("Open until %{time}", { time: time(at!) }) : at ? t("Closed, opens at %{time}", { time: time(at) }) : t("Closed now")}</span>;
}

function Hours({ locationId, kind }: { locationId: number; kind: "opening" | "happy" }) {
  const { getString } = useStrings();
  const opening = useLocationOpeningHours(locationId as any);
  const happy = useLocationHappyHours(locationId as any);
  const rows = [...((kind === "opening" ? opening.data : happy.data) ?? [])].sort((a: any, b: any) => Math.min(...a.days) - Math.min(...b.days));
  if (!rows.length) return null;
  return (
    <Card title={getString(kind === "opening" ? "location.opening_hours" : "location.happy_hours")}>
      <dl className="hours">
        {rows.map((h: any) => (
          <div key={h.id} data-today={h.days.includes(((new Date().getDay() + 6) % 7) + 1) || undefined}><dt>{formatOpeningDays(h.days, getString)}</dt><dd>{time(h.open_time)} – {time(h.close_time)}</dd></div>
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
    <Section title={getString("location.beers_logged")}>
      <ul className="list list--stack">{data.map((d: any) => <li key={d.id}><DrinkRow drink={d} press onClick={() => router.push(`/drinks/${d.id}`)} /></li>)}</ul>
    </Section>
  );
}

function Nearby({ locationId }: { locationId: number }) {
  const { getString } = useStrings();
  const { data = [] } = useNearbyLocationsByLocation(locationId, 5);
  if (!data.length) return null;
  return (
    <Section title={getString("location.nearby_places")}>
      {/* Replace, not push: hopping bar to bar, Back still goes straight to where you came from. */}
      <ul className="list list--stack">{(data as any[]).map((l) => <li key={l.id}><LocationRow location={l} press onClick={() => router.replace(`/locations/${l.id}`)} /></li>)}</ul>
    </Section>
  );
}

function Recent({ visits }: { visits: any[] }) {
  const { getString } = useStrings();
  // One row a person: their latest visit here, with everything they drank on it (`visits` has a line per drink, newest first).
  const people = new Map<string, any[]>();
  for (const v of visits) {
    const who = String(v.visit?.user?.user_id ?? v.visit?.id);
    const logs = people.get(who);
    if (!logs) people.set(who, [v]);
    else if (logs[0].visit?.id === v.visit?.id) logs.push(v);
  }
  const recent = [...people.values()].slice(0, 8);
  return (
    <Section title={getString("location.recent_activities.title")}>
      {recent.length ? (
        <ul className="list list--stack">{recent.map((logs) => {
          const [v] = logs;
          const to = v.visit?.user ? `/users/${v.visit.user.username}` : v.drink ? `/drinks/${v.drink.id}` : null;
          return <li key={v.id}><ActivityRow logs={logs} press onClick={to ? () => router.push(to) : undefined} /></li>;
        })}</ul>
      ) : <p className="muted">{getString("location.recent_activities.empty")}</p>}
    </Section>
  );
}
