import useLocationSearch from "@/api/searches/locationSearch";
import { useSetSelectedLocation } from "@/api/selected";
import { LOCATION_AWAY_ID, LOCATION_AWAY_NAME, LOCATION_HOME_ID, LOCATION_HOME_NAME } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { router, useLocalSearchParams } from "../../../router";
import BigButton from "../../../ui/BigButton";
import PressButton from "../../../ui/PressButton";
import { SearchInput } from "../../../ui/Field";
import { LocationRow } from "../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../ui/State";
import { t } from "../../../ui/i18n";

/** Pick a location: nearby first, then the rest; search by name. */
export default function SearchLocations() {
  const { getString } = useStrings();
  const select = useSetSelectedLocation();
  const { includeHome } = useLocalSearchParams<{ includeHome?: string }>();
  const { query, setQuery, searchResults, nearby, suggestions, isLoading, error } = useLocationSearch(5);
  const pick = (l: { id: number; name: string }) => {
    select({ id: l.id, name: l.name });
    router.back();
  };
  const list = (items: any[]) => (
    <ul className="list list--cards">
      {items.map((l) => <li key={l.id}><LocationRow location={l} press onClick={() => pick(l)} /></li>)}
    </ul>
  );
  return (
    <div className="page picker">
      <SearchInput value={query} onChange={setQuery} placeholder={t("Bar, pub, café…")} autoFocus label={t("Search locations")} />
      {includeHome !== "isFalse" ? (
        <div className="btn-row">
          <PressButton className="tile" onClick={() => pick({ id: LOCATION_HOME_ID, name: LOCATION_HOME_NAME })}>
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>{t("At home or a shop")}</span>
          </PressButton>
          <PressButton className="tile" onClick={() => pick({ id: LOCATION_AWAY_ID, name: LOCATION_AWAY_NAME })}>
            <i className="fa-solid fa-plane" aria-hidden="true" />
            <span><span>{t("Away")}</span> <span className="small muted">{t("not in Marseille")}</span></span>
          </PressButton>
        </div>
      ) : null}
      {error ? <ErrorNotice error={error} /> : isLoading ? <SkeletonList /> : query ? (
        searchResults.length ? <Section title={getString("search.search_results")}>{list(searchResults)}</Section> : (
          <Empty title={getString("search.no_results")} action={<BigButton onClick={() => router.replace("/locations/new")}>{t("Add “%{q}”", { q: query })}</BigButton>} />
        )
      ) : (
        <>
          {nearby.length ? <Section title={getString("search.locations.nearby")}>{list(nearby)}</Section> : null}
          {suggestions?.length ? <Section title={getString("search.locations.suggestions")}>{list(suggestions)}</Section> : null}
          {!nearby.length && !suggestions?.length ? <Empty title={getString("search.locations.no_locations_available")} /> : null}
        </>
      )}
    </div>
  );
}
