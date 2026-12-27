import { useQueryClient } from "@tanstack/react-query";
import useDrinkSearch from "@/api/searches/drinkSearch";
import { useSelectedLocationQuery } from "@/api/selected";
import { useUserVisitCurrent } from "@/api/visits";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { router } from "../../../router";
import BigButton from "../../../ui/BigButton";
import { SearchInput } from "../../../ui/Field";
import { DrinkRow } from "../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../ui/State";
import { t } from "../../../ui/i18n";

/** Pick a drink: what this bar serves first, then everything. */
export default function SearchDrinks() {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: location } = useSelectedLocationQuery();
  const { query, setQuery, searchResults, local, suggestions, isLoading, error } = useDrinkSearch(location?.id, 8);
  // What you've had tonight comes first: the likeliest next one.
  const { userId } = useAuth();
  const { data: visit } = useUserVisitCurrent(userId);
  const tonight = [...new Map(((visit as any)?.drinks ?? []).slice().reverse().map((d: any) => [String(d.drink_id), { id: d.drink_id, name: d.name, type: d.type, subtype: d.subtype, brewery: d.brewery, alcohol_percentage: d.alcohol_percentage }])).values()] as any[];
  const tonightIds = new Set(tonight.map((d) => String(d.id)));
  const notTonight = (xs: any[]) => xs.filter((d) => !tonightIds.has(String(d.id)));
  const pick = (d: any) => {
    queryClient.setQueryData(["selected", "drink"], { id: d.id, name: d.name });
    router.back();
  };
  const list = (items: any[]) => (
    <ul className="list list--cards">
      {items.filter((d, i) => items.findIndex((x) => x.id === d.id) === i).map((d) => <li key={d.id}><DrinkRow drink={d} press onClick={() => pick(d)} /></li>)}
    </ul>
  );
  return (
    <div className="page picker">
      <SearchInput value={query} onChange={setQuery} placeholder={t("Beer, brewery, style…")} autoFocus label={t("Search drinks")} />
      {error ? <ErrorNotice error={error} /> : isLoading ? <SkeletonList /> : query ? (
        searchResults.length ? <Section title={getString("search.search_results")}>{list(searchResults)}</Section> : (
          <Empty title={getString("search.no_results")} action={<BigButton onClick={() => router.replace("/drinks/new")}>{t("Add “%{q}”", { q: query })}</BigButton>} />
        )
      ) : (
        <>
          {tonight.length ? <Section title={t("Tonight here")}>{list(tonight)}</Section> : null}
          {notTonight(local).length ? <Section title={getString("search.drinks.beers_logged_at") + (location?.name ?? "")}>{list(notTonight(local))}</Section> : null}
          {notTonight(suggestions).length ? <Section title={getString("search.drinks.suggested_drinks")}>{list(notTonight(suggestions))}</Section> : tonight.length ? null : <Empty title={getString("search.drinks.no_drinks_available")} />}
        </>
      )}
    </div>
  );
}
