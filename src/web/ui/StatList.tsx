/** The six "Your stats" lists: drinks or places you had, favourited or disliked. */
import { useInfiniteQuery } from "@tanstack/react-query";
import { useDrinkCount } from "@/api/drinks";
import { useLocationCount } from "@/api/locations";
import { useUserFavouriteDrinksList } from "@/api/favourites/drinks";
import { useUserFavouriteLocationsList } from "@/api/favourites/locations";
import { useUserDislikedDrinksList } from "@/api/dislikes/drinks";
import { useUserDislikedLocationsList } from "@/api/dislikes/locations";
import { useUserVisitStats } from "@/api/visits/visit_stats";
import { api, q } from "@/lib/convex";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import Button from "./Button";
import { DrinkRow, LocationRow } from "./rows";
import { Empty, SkeletonList } from "./State";
import { t, nf } from "./i18n";

type Kind = "drinks" | "locations";
const PAGE = 10;

export function ConsumedList({ kind }: { kind: Kind }) {
  const { userId } = useAuth();
  const { language } = useStrings();
  const { data: stats, isPending } = useUserVisitStats(userId);
  const ids: number[] = ((kind === "drinks" ? stats?.consumedDrinkIds : stats?.visitedLocationIds) ?? []).map(Number);
  const pages = useInfiniteQuery({
    queryKey: ["stats", kind, userId, language, ids.join(",")],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const slice = ids.slice(pageParam * PAGE, pageParam * PAGE + PAGE);
      const data = await (kind === "drinks" ? q(api.catalog.drinksByIds, { ids: slice, language }) : q(api.places.locationListByIds, { ids: slice, language }));
      return { data: (data as any[]) ?? [], next: (pageParam + 1) * PAGE < ids.length ? pageParam + 1 : undefined };
    },
    getNextPageParam: (p) => p.next,
    enabled: !!stats,
  });
  const drinkCount = useDrinkCount().data, placeCount = useLocationCount().data;
  const total = kind === "drinks" ? drinkCount : placeCount;
  const had = kind === "drinks" ? stats?.totalUniqueDrinks ?? 0 : stats?.totalUniqueLocations ?? 0;
  const items = pages.data?.pages.flatMap((p) => p.data) ?? [];
  return (
    <List
      loading={isPending || pages.isPending}
      summary={total ? <><b className="stat-big">{had}</b> {t(kind === "drinks" ? "of %{n} drinks in Boilà" : "of %{n} places in Boilà", { n: total })} · {nf((had / total) * 100)}{"\u202f"}%</> : null}
      items={items}
      kind={kind}
      empty={kind === "drinks" ? "You haven't logged a drink yet." : "You haven't checked in anywhere yet."}
      more={pages.hasNextPage ? <Button variant="light" block loading={pages.isFetchingNextPage} onClick={() => pages.fetchNextPage()}>{t("Load more")}</Button> : null}
    />
  );
}

export function LikedList({ kind, mode }: { kind: Kind; mode: "favourite" | "disliked" }) {
  const { userId } = useAuth();
  // Call every list hook (rules of hooks), use the one this page shows.
  const all = { drinks: { favourite: useUserFavouriteDrinksList(userId, 999), disliked: useUserDislikedDrinksList(userId, 999) }, locations: { favourite: useUserFavouriteLocationsList(userId, 999), disliked: useUserDislikedLocationsList(userId, 999) } };
  const { data = [], isPending } = all[kind][mode] as { data?: any[]; isPending: boolean };
  const drinkCount = useDrinkCount().data, placeCount = useLocationCount().data;
  const total = kind === "drinks" ? drinkCount : placeCount;
  const items = data.map((x: any) => (kind === "drinks" ? x.drink : x.location)).filter(Boolean);
  const noun = t(kind === "drinks" ? "drinks" : "places");
  return (
    <List
      loading={isPending}
      summary={items.length && total ? <><b className="stat-big">{items.length}</b> {t("of %{total} %{noun}", { total, noun })}</> : null}
      items={items}
      kind={kind}
      empty={t(mode === "favourite" ? (kind === "drinks" ? "No favourite drinks yet. Tap the heart on a drink to add it." : "No favourite places yet. Tap the heart on a place to add it.") : (kind === "drinks" ? "No disliked drinks. Use “Not for me” on a drink to hide it from suggestions." : "No disliked places. Use “Not for me” on a place to hide it from suggestions."))}
    />
  );
}

function List({ loading, summary, items, kind, empty, more }: { loading: boolean; summary: React.ReactNode; items: any[]; kind: Kind; empty: string; more?: React.ReactNode }) {
  if (loading) return <div className="page"><SkeletonList rows={5} /></div>;
  return (
    <div className="page page--wide stack">
      {summary ? <p className="stat-summary">{summary}</p> : null}
      {items.length ? (
        <ul className="list list--cards grid grid--2">
          {items.map((it) => <li key={it.id}>{kind === "drinks" ? <DrinkRow drink={it} href={`/drinks/${it.id}`} /> : <LocationRow location={it} href={`/locations/${it.id}`} />}</li>)}
        </ul>
      ) : <Empty title={empty} />}
      {more}
    </div>
  );
}
