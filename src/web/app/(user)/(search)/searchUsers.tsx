import { useQueryClient } from "@tanstack/react-query";
import useUserSearch from "@/api/searches/userSearch";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { useUserVisitCurrent } from "@/api/visits";
import { useUpdateUserVisitAttendees } from "@/api/visits/visit_attendees";
import { router, useLocalSearchParams } from "../../../router";
import BigButton from "../../../ui/BigButton";
import { SearchInput } from "../../../ui/Field";
import { UserRow } from "../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../ui/State";
import { friendlyError } from "../../../ui/errors";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";

/**
 * Pick the people you're with. Opened by the check-in (`then`), confirming saves them on tonight's visit and goes on;
 * anywhere else (a past visit, a group) it hands them back.
 */
export default function SearchUsers() {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const s = useUserSearch(userId!);
  const { then } = useLocalSearchParams<{ then?: string }>();
  const { data: current } = useUserVisitCurrent(userId);
  const update = useUpdateUserVisitAttendees();
  const done = () => {
    queryClient.setQueryData(["selected", "users"], s.selectedUserIds);
    if (!then || !current?.id) return router.back();
    update.mutate(
      { visitId: current.id, newAttendeeIds: s.selectedUserIds },
      {
        onSuccess: () => router.finishStep(then === "home" ? null : "/add-drink"),
        onError: (e) => toast(friendlyError(e, t("Couldn't save. Try again.")), "error"),
      },
    );
  };
  const list = (title: string, people: any[]) => people.length ? (
    <Section title={title}>
      <ul className="list list--cards">
        {people.map((u) => <li key={u.user_id}><UserRow user={u} follow={false} press onClick={() => s.handleAddUserId(u.user_id)} /></li>)}
      </ul>
    </Section>
  ) : null;
  return (
    <div className="page flow picker">
      <SearchInput value={s.query} onChange={s.setQuery} placeholder={t("Name or username")} autoFocus label={t("Search people")} />
      {s.selectedUsers.length ? (
        <Section title={getString("search.users.selected")}>
          <ul className="list list--cards list--picked">
            {s.selectedUsers.map((u: any) => (
              <li key={u.user_id}>
                <UserRow user={u} follow={false} end={<button type="button" className="icon-btn" aria-label={t("Remove %{name}", { name: u.username })} onClick={() => s.handleRemoveUserId(u.user_id)}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {s.error ? <ErrorNotice error={s.error} /> : s.isLoading ? <SkeletonList /> : s.query.trim() ? (
        list(getString("search.search_results"), s.searchResults) ?? <Empty title={getString("search.no_results")} />
      ) : s.buddies.length || s.suggestions.length ? (
        <>
          {list(t("Your buddies"), s.buddies)}
          {list(s.buddies.length ? t("Other people") : getString("search.users.suggestions"), s.suggestions)}
        </>
      ) : s.selectedUsers.length ? null : <Empty title={t("No one to add yet")}>{t("Buddy up with people from Explore and they'll show up here.")}</Empty>}
      <div className="flow-foot step-foot">
        <BigButton loading={update.isPending} onClick={done}>{t("Confirm")}</BigButton>
      </div>
    </div>
  );
}
