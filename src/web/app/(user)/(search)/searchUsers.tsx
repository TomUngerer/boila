import { useQueryClient } from "@tanstack/react-query";
import useUserSearch from "@/api/searches/userSearch";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { router } from "../../../router";
import Button from "../../../ui/Button";
import { SearchInput } from "../../../ui/Field";
import { UserRow } from "../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../ui/State";
import { t } from "../../../ui/i18n";

/** Pick the people you're with. */
export default function SearchUsers() {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const s = useUserSearch(userId!);
  const done = () => {
    queryClient.setQueryData(["selected", "users"], s.selectedUserIds);
    router.back();
  };
  const people = s.query ? s.searchResults : s.suggestions;
  return (
    <div className="page flow">
      <SearchInput value={s.query} onChange={s.setQuery} placeholder={t("Name or username")} autoFocus label={t("Search people")} />
      {s.selectedUsers?.length ? (
        <Section title={getString("search.users.selected")}>
          <ul className="list list--cards">
            {s.selectedUsers.map((u: any) => (
              <li key={u.user_id}>
                <UserRow user={u} follow={false} end={<button type="button" className="icon-btn" aria-label={`Remove ${u.username}`} onClick={() => s.handleRemoveUserId(u.user_id)}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {s.error ? <ErrorNotice error={s.error} /> : s.isLoading ? <SkeletonList /> : people?.length ? (
        <Section title={s.query ? getString("search.search_results") : getString("search.users.suggestions")}>
          <ul className="list list--cards">
            {people.map((u: any) => <li key={u.user_id}><UserRow user={u} onClick={() => s.handleAddUserId(u.user_id)} /></li>)}
          </ul>
        </Section>
      ) : s.query ? <Empty title={getString("search.no_results")} /> : <Empty title={t("No one to add yet")}>{t("Buddy up with people from Explore and they'll show up here.")}</Empty>}
      <div className="flow-foot">
        <Button block onClick={done}>{t("Confirm")}</Button>
      </div>
    </div>
  );
}
