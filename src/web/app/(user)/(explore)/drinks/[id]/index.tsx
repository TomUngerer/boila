import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrink } from "@/api/drinks";
import { usePlacesWith } from "@/api/menus";
import { ago } from "../../../../../ui/ago";
import Button from "../../../../../ui/Button";
import { useNearbyLocations } from "@/api/locations/nearby_locations";
import { useVisitListByDrink } from "@/api/visits/visits_by_drink";
import { useIsDrinkFavourited, useToggleUserFavouriteDrink } from "@/api/favourites/drinks";
import { useIsDrinkDisliked, useToggleUserDislikedDrink } from "@/api/dislikes/drinks";
import { useEditsLive } from "@/api/caps";
import { LOCATION_HOME_ID } from "@/constants/Data";
import { calculateUnits } from "@/helpers/calculateUnits";
import { countryName } from "@/helpers/countries";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen, useLocalSearchParams } from "../../../../../router";
import { useCanEdit } from "../../../../../ui/editing";
import EditWaiting from "../../../../../ui/EditWaiting";
import StackList from "../../../../../ui/StackList";
import Avatar from "../../../../../ui/Avatar";
import BeerAmount from "../../../../../ui/drink/BeerAmount";
import Icon from "../../../../../ui/Icon";
import { Activity, Amenities, Card, DetailTop, HeroAction, Stats } from "../../../../../ui/detail";
import { useListedDrink } from "../../../../../ui/known";
import { SkBelow } from "../../../../../ui/Skeleton";
import { coming } from "../../../../../ui/coming";
import { Empty, Loading, Section } from "../../../../../ui/State";
import { placeName } from "../../../../../ui/placePage";
import { t, abv, ml, units as fmtUnits } from "../../../../../ui/i18n";
import { useUserVisitCurrent } from "@/api/visits";
import { drinkName } from "../../../../../ui/plain";
import BigButton from "../../../../../ui/BigButton";
import UnitsInfo from "../../../../../ui/UnitsInfo";
import { LocationRow } from "../../../../../ui/rows";
import { useLogDrink } from "../../../../../ui/useLogDrink";
import { fmtSize, kindOf, lastMl, SIZES, type Kind } from "../../../../../ui/drinkSizes";

/** One tap logs this much of a kind of drink you've never had. */
const USUAL: Record<Kind, number> = { beer: 500, wine: 120, spirit: 20, cocktail: 200 };

/** A drink: what it is, who drinks it where, and how many units a glass is. */
export default function DrinkPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const num = Number(id);
  const { userId } = useAuth();
  const { getString, language } = useStrings();
  const queryClient = useQueryClient();
  const asked = useDrink(num), { isError } = asked;
  const listed = useListedDrink(num);
  const drink: typeof asked.data = asked.data ?? listed;
  const logged = useVisitListByDrink(num), logs = logged.data ?? [];
  const places = usePlacesWith(num); // for FoundAt, below: asked for here, it comes with the drink instead of after it
  const { isFavourited, isLoading: favBusy } = useIsDrinkFavourited(num);
  const { isDisliked, isLoading: disBusy } = useIsDrinkDisliked(num);
  const { data: live } = useEditsLive();
  const canEdit = useCanEdit();
  const fav = useToggleUserFavouriteDrink();
  const dis = useToggleUserDislikedDrink();
  // Checked in somewhere: log this drink there in one tap, at the size you last had it.
  const { data: current } = useUserVisitCurrent(userId);
  const { log, isPending: logging } = useLogDrink();

  if (isError) return <><Screen options={{ title: "Drink" }} /><div className="page"><Empty page title={t("This drink doesn't exist any more.")} action={<Link href="/explore" className="btn btn--small">{t("Explore drinks")}</Link>} /></div></>;
  const wine = String(drink?.type?.name ?? "").toLowerCase() === "wine";
  const edit = () => {
    queryClient.setQueryData(["selected", "country"], drink?.country || null);
    queryClient.setQueryData(["selected", "drink_type"], drink?.type || null);
    queryClient.setQueryData(["selected", "drink_sub_type"], drink?.subtype || null);
    router.push(`/drinks/${id}/edit`);
  };

  const people = new Set(logs.map((l: any) => l.visit?.user?.user_id)).size;
  const country = drink?.country?.name ? countryName(drink.country.name, language) : null;
  const mine = logs.filter((l: any) => l.visit?.user?.user_id === userId);
  const totalMl = logs.reduce((a: number, l: any) => a + l.ml, 0);
  const myMl = mine.reduce((a: number, l: any) => a + l.ml, 0);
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
            <HeroAction icon="heart" text={t("Like")} label={t(isFavourited ? "Remove from favourites" : "Add to favourites")} pressed={isFavourited} tone="red" gone={isDisliked && !isFavourited} disabled={favBusy} onClick={() => { if (!fav.isPending) fav.mutate({ drinkId: num, isFavourite: isFavourited }); }} />
            <HeroAction icon="face-meh" text={t("Not for me")} label={t(isDisliked ? "Undo not for me" : "Not for me")} pressed={isDisliked} tone="tint" gone={isFavourited} disabled={disBusy} onClick={() => { if (!dis.isPending) dis.mutate({ drinkId: num, isDisliked }); }} />
            {canEdit && !drink.plain ? <HeroAction icon="pen" label={t(live ? "Edit drink" : "Suggest a change")} onClick={edit} /> : null}
          </>
        ) : null}
      />
      {!drink ? <Loading /> : (
        <div className="page page--wide place picker slab">
          <header className="place-head">
            <h1 className="me-name">{drinkName(drink)}</h1>
            {drink.brewery && drink.brewery.toLowerCase() !== String(drink.name).toLowerCase() ? <p className="me-user">{getString("drink.by")} {drink.brewery}</p> : null}
            <p className="me-facts">
              {drink.alcohol_percentage != null ? <span>{wine || drink.plain ? "~" : ""}{abv(drink.alcohol_percentage)}</span> : null}
              {drink.subtype?.name || drink.type?.name ? <span>{drink.subtype?.name || drink.type?.name}</span> : null}
              {country ? <span><Link href={`/explore?tab=drinks&q=${encodeURIComponent(country)}`} aria-label={t("More from %{country}", { country })}>{country}</Link></span> : null}
            </p>
            <EditWaiting kind="drink" num={num} />
          </header>
          {current?.id && current.location?.name ? (() => {
            const size = Number(lastMl(num, kindOf(drink))) || USUAL[kindOf(drink)];
            return (
              <BigButton className="place-go" loading={logging} sub={`${ml(size)} · ${placeName(current.location)}`} onClick={() => log(current, { id: num, name: drink.name }, size)}>
                {t("Add this drink")}
              </BigButton>
            );
          })() : null}

          {coming(asked, logged, places) ? <SkBelow rows /> : <>
          {logs.length ? (
            <Stats items={[
              { icon: <Icon name="calendar-check" />, label: getString("drink.total_logs"), value: logs.length },
              { icon: <Icon name="users" />, label: getString("drink.unique_logs"), value: people },
              { icon: userId ? <Avatar userId={userId} size={36} /> : null, label: getString("drink.your_logs"), value: mine.length },
            ]} />
          ) : null}
          <div className="split split--drink">
            {!wine ? <aside><FoundAt drink={num} /></aside> : null}
            <div className="stack">
              {drink.attributes?.length ? <Amenities ids={drink.attributes as any} /> : null}
              {drink.alcohol_percentage ? <Units abv={drink.alcohol_percentage} kind={kindOf(drink)} usual={Number(lastMl(num, kindOf(drink))) || USUAL[kindOf(drink)]} /> : null}
              {!wine && totalMl > 0 ? (
                <div className="grid grid--2">
                  <Card title={getString("drink.total_amount_consumed")}><BeerAmount ml={totalMl} size={50} /></Card>
                  {myMl > 0 && myMl !== totalMl ? <Card title={getString("drink.total_amount_consumed_by_you")}><BeerAmount ml={myMl} size={50} /></Card> : null}
                </div>
              ) : null}
              {recent.length ? (
                <Card title={getString("drink.recent_activities.title")}>
                  <ul className="list list--divided">{recent.map((l: any) => <Activity key={l.id} log={l} wine={wine} />)}</ul>
                </Card>
              ) : null}
            </div>
          </div>
          </>}
        </div>
      )}
    </>
  );
}

/** The places that serve it, nearest first with how far they are; by name when the phone doesn't say where it is. */
function FoundAt({ drink }: { drink: number }) {
  const canEdit = useCanEdit();
  const { data: places = [], isPending } = usePlacesWith(drink);
  const { data: near, isDefault } = useNearbyLocations(Infinity);
  const list = useMemo(() => {
    const far = new Map((near as any[]).map((l) => [l.id, l.distance]));
    return places.map((p) => (isDefault ? p : { ...p, distance: far.get(p.id) })).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || 0);
  }, [places, near, isDefault]);
  if (isPending || (!list.length && !canEdit)) return null;
  return (
    <Section title={t("Where to find it")}>
      {list.length ? <StackList items={list} row={(p) => <LocationRow location={p} note={p.confirmed_at ? t("Last seen %{when}", { when: ago(p.confirmed_at) }) : undefined} press onClick={() => router.push(`/places/${p.id}`)} />} />
        : <p className="muted">{t("Nobody has said yet. Seen it somewhere?")}</p>}
      {canEdit ? <Button variant="light" className="menu-add" press={() => router.push(`/search/places?includeHome=isFalse&drink=${drink}`)}><Icon name="plus" size={14} /> {t("Add a place")}</Button> : null}
    </Section>
  );
}

/** Opens on `usual`, the size the button above adds. */
function Units({ abv: drinkAbv, kind, usual }: { abv: number; kind: Kind; usual: number }) {
  const { getString } = useStrings();
  const sizes = SIZES[kind];
  const [sizeMl, setSizeMl] = useState((sizes.find((s) => s.ml === usual) ?? sizes[0]).ml);
  const units = calculateUnits(sizeMl, drinkAbv);
  return (
    <Card title={<span className="spread grow">{getString("drink.units_calculator")}<span className="units-out" aria-live="polite">{fmtUnits(units)}</span></span>}>
      <div className="sizes-grid" style={{ gridTemplateColumns: `repeat(${sizes.length}, minmax(0, 1fr))` }}>
        {sizes.map((s) => (
          <button key={s.ml} type="button" className="size" aria-pressed={sizeMl === s.ml} onClick={() => setSizeMl(s.ml)}>
            <span className="size-icon"><img src={s.icon} alt="" width={40} height={40} style={s.scale ? { transform: `scale(${s.scale})` } : undefined} /></span>
            <span className="bold">{t(s.label)}</span>
            <span className="small muted">{fmtSize(s.ml)}</span>
          </button>
        ))}
      </div>
      <UnitsInfo />
    </Card>
  );
}
