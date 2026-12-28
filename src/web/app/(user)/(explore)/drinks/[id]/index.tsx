import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrink } from "@/api/drinks";
import { useNearbyLocations } from "@/api/locations/nearby_locations";
import { useVisitListByDrink } from "@/api/visits/visits_by_drink";
import { useIsDrinkFavourited, useToggleUserFavouriteDrink } from "@/api/favourites/drinks";
import { useIsDrinkDisliked, useToggleUserDislikedDrink } from "@/api/dislikes/drinks";
import { useIsAdmin } from "@/api/me";
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { calculateUnits } from "@/helpers/calculateUnits";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen, useLocalSearchParams } from "../../../../../router";
import Avatar from "../../../../../ui/Avatar";
import BeerAmount from "../../../../../ui/drink/BeerAmount";
import Icon from "../../../../../ui/Icon";
import { Activity, Amenities, Card, DetailTop, HeroAction, Stats } from "../../../../../ui/detail";
import { Empty, Loading, Section } from "../../../../../ui/State";
import { t, abv, ml, units as fmtUnits } from "../../../../../ui/i18n";
import { useUserVisitCurrent } from "@/api/visits";
import BigButton from "../../../../../ui/BigButton";
import { LocationRow } from "../../../../../ui/rows";
import { useLogDrink } from "../../../../../ui/useLogDrink";

/** The size last logged for this drink on this phone (add-drink remembers it). */
const rememberedMl = (drinkId: number) => { try { const m = JSON.parse(localStorage.getItem("boila:last-ml") ?? "{}"); return m[drinkId] ?? ""; } catch { return ""; } };

const BEER_SIZES = [
  { ml: 125, key: "units.galopin", icon: "/assets/images/quickadd-half.svg" },
  { ml: 250, key: "units.half", icon: "/assets/images/quickadd-half.svg" },
  { ml: 330, key: "units.bottle", icon: "/assets/images/quickadd-bottle.svg" },
  { ml: 500, key: "units.pint", icon: "/assets/images/quickadd-pint.svg" },
];
const WINE_SIZES = [
  { ml: 125, key: "units.small", icon: "/assets/images/quickadd-wine-glass.svg" },
  { ml: 175, key: "units.medium", icon: "/assets/images/quickadd-wine-glass.svg" },
  { ml: 250, key: "units.large", icon: "/assets/images/quickadd-wine-glass.svg" },
];

/** A drink: what it is, who drinks it where, and how many units a glass is. */
export default function DrinkPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const num = Number(id);
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: drink, isPending, isError } = useDrink(num);
  const { data: logs = [] } = useVisitListByDrink(num);
  const { isFavourited, isLoading: favBusy } = useIsDrinkFavourited(num);
  const { isDisliked, isLoading: disBusy } = useIsDrinkDisliked(num);
  const { data: isAdmin } = useIsAdmin();
  const fav = useToggleUserFavouriteDrink();
  const dis = useToggleUserDislikedDrink();
  // Checked in somewhere: log this drink there in one tap, at the size you last had it.
  const { data: current } = useUserVisitCurrent(userId);
  const { log, isPending: logging } = useLogDrink();

  if (isError) return <><Screen options={{ title: "Drink" }} /><div className="page"><Empty title={t("This drink doesn't exist any more.")} action={<Link href="/explore" className="btn btn--small">{t("Explore drinks")}</Link>} /></div></>;
  const wine = String(drink?.type?.name ?? "").toLowerCase() === "wine";
  const edit = () => {
    queryClient.setQueryData(["selected", "country"], drink?.country || null);
    queryClient.setQueryData(["selected", "drink_type"], drink?.type || null);
    queryClient.setQueryData(["selected", "drink_sub_type"], drink?.subtype || null);
    router.push(`/drinks/${id}/edit`);
  };

  const people = new Set(logs.map((l: any) => l.visit?.user?.user_id)).size;
  const mine = logs.filter((l: any) => l.visit?.user?.user_id === userId);
  const totalMl = logs.reduce((a: number, l: any) => a + l.ml, 0);
  const myMl = mine.reduce((a: number, l: any) => a + l.ml, 0);
  const places = [...new Map(
    logs.map((l: any) => l.visit?.location).filter((l: any) => l && l.id !== LOCATION_HOME_ID && l.id !== LOCATION_AWAY_ID).map((l: any) => [l.id, l]),
  ).values()] as any[];
  const seen = new Set<string>();
  const recent = logs.filter((l: any) => l.visit?.location?.id !== LOCATION_HOME_ID).filter((l: any) => {
    const u = l.visit?.user?.user_id;
    if (seen.has(u)) return false;
    seen.add(u);
    return true;
  }).slice(0, 10);

  return (
    <>
      <Screen options={{ headerShown: false, title: drink?.name ?? t("Drink") }} />
      <DetailTop
        actions={drink ? (
          <>
            {!isDisliked ? <HeroAction icon="heart" text={t("Like")} label={t(isFavourited ? "Remove from favourites" : "Add to favourites")} pressed={isFavourited} tone="red" disabled={favBusy || fav.isPending} onClick={() => fav.mutate({ drinkId: num, isFavourite: isFavourited })} /> : null}
            {!isFavourited ? <HeroAction icon="face-meh" text={t("Not for me")} label={t(isDisliked ? "Undo not for me" : "Not for me")} pressed={isDisliked} tone="tint" disabled={disBusy || dis.isPending} onClick={() => dis.mutate({ drinkId: num, isDisliked })} /> : null}
            {isAdmin ? <HeroAction icon="pen" label={t("Edit drink")} onClick={edit} /> : null}
          </>
        ) : null}
      />
      {isPending || !drink ? <Loading /> : (
        <div className="page page--wide place picker slab">
          <header className="place-head">
            <h1 className="me-name">{drink.name}</h1>
            {drink.brewery && drink.brewery.toLowerCase() !== String(drink.name).toLowerCase() ? <p className="me-user">{getString("drink.by")} {drink.brewery}</p> : null}
            <p className="me-facts">
              {drink.alcohol_percentage ? <span>{wine ? "~" : ""}{abv(drink.alcohol_percentage)}</span> : null}
              {drink.subtype?.name || drink.type?.name ? <span>{drink.subtype?.name || drink.type?.name}</span> : null}
              {drink.country?.name ? <span>{drink.country.name}</span> : null}
            </p>
          </header>
          {current?.id && current.location?.name ? (() => {
            const size = Number(rememberedMl(num)) || (current.drinks ?? []).at(-1)?.ml || (wine ? 120 : 500);
            return (
              <BigButton className="place-go" loading={logging} sub={`${ml(size)} · ${current.location.name}`} onClick={() => log(current, { id: num, name: drink.name }, size)}>
                {t("Add this drink")}
              </BigButton>
            );
          })() : null}

          {logs.length ? (
            <Stats items={[
              { icon: <Icon name="calendar-check" />, label: getString("drink.total_logs"), value: logs.length },
              { icon: <Icon name="users" />, label: getString("drink.unique_logs"), value: people },
              { icon: userId ? <Avatar userId={userId} size={36} /> : null, label: getString("drink.your_logs"), value: mine.length },
            ]} />
          ) : null}
          <div className="split split--drink">
            {!wine && places.length ? <aside><FoundAt places={places} /></aside> : null}
            <div className="stack">
              {drink.attributes?.length ? <Amenities ids={drink.attributes as any} /> : null}
              {drink.alcohol_percentage ? <Units abv={drink.alcohol_percentage} wine={wine} /> : null}
              {!wine && totalMl > 0 ? (
                <div className="grid grid--2">
                  <Card title={getString("drink.total_amount_consumed")}><BeerAmount ml={totalMl} size={50} /></Card>
                  {myMl > 0 && myMl !== totalMl ? <Card title={getString("drink.total_amount_consumed_by_you")}><BeerAmount ml={myMl} size={50} /></Card> : null}
                </div>
              ) : null}
              <Card title={getString("drink.recent_activities.title")}>
                {recent.length ? <ul className="list list--divided">{recent.map((l: any) => <Activity key={l.id} log={l} wine={wine} />)}</ul> : <p className="muted">{getString("drink.recent_activities.empty")}</p>}
              </Card>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const FOUND_MAX = 5;

/** The places it's been logged at, nearest first with how far they are; in the order they were logged when the phone doesn't say where it is. */
function FoundAt({ places }: { places: any[] }) {
  const { getString } = useStrings();
  const { data: near, isDefault } = useNearbyLocations(Infinity);
  const [all, setAll] = useState(false);
  const list = useMemo(() => {
    const byId = new Map((near as any[]).map((l) => [l.id, l]));
    // `near` has each place's type and address too.
    return places
      .map((p) => { const l = byId.get(p.id); return l ? { ...l, distance: isDefault ? undefined : l.distance } : p; })
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || 0);
  }, [places, near, isDefault]);
  // One more than the limit is shown rather than hidden behind a button of the same size.
  const shown = all || list.length <= FOUND_MAX + 1 ? list : list.slice(0, FOUND_MAX);
  return (
    <Section title={getString("drink.found_at")}>
      <ul className="list list--stack">
        {shown.map((p) => <li key={p.id}><LocationRow location={p} press onClick={() => router.push(`/places/${p.id}`)} /></li>)}
        {shown.length < list.length ? <li><button type="button" className="item item--more" onClick={() => setAll(true)}>{t("Show all %{n}", { n: list.length })}</button></li> : null}
      </ul>
    </Section>
  );
}

function Units({ abv: drinkAbv, wine }: { abv: number; wine: boolean }) {
  const { getString } = useStrings();
  const sizes = wine ? WINE_SIZES : BEER_SIZES;
  const [sizeMl, setSizeMl] = useState(sizes[0].ml);
  const units = calculateUnits(sizeMl, drinkAbv);
  return (
    <Card title={<span className="spread grow">{getString("drink.units_calculator")}<span className="units-out" aria-live="polite">{fmtUnits(units)}</span></span>}>
      <div className="sizes-grid" style={{ gridTemplateColumns: `repeat(${sizes.length}, minmax(0, 1fr))` }}>
        {sizes.map((s) => (
          <button key={s.ml} type="button" className="size" aria-pressed={sizeMl === s.ml} onClick={() => setSizeMl(s.ml)}>
            <span className="size-icon"><img src={s.icon} alt="" width={40} height={40} /></span>
            <span className="bold">{getString(s.key)}</span>
            <span className="small muted">{s.ml} ml</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
