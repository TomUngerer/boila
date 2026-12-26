import { useEffect, useState } from "react";
import { useUpdateUserVisitAttendees } from "@/api/visits/visit_attendees";
import { useUserVisitCurrent } from "@/api/visits";
import { useSelectedUsersQuery } from "@/api/selected";
import { useFriendGroupsByUser } from "@/api/groups";
import { arraysEqual } from "@/helpers/arraysEqual";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, useLocalSearchParams } from "../../../router";
import Button from "../../../ui/Button";
import AvatarGroup from "../../../ui/AvatarGroup";
import { Loading, SkeletonList } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";
import { friendlyError } from "../../../ui/errors";

const idsOf = (list: any[] | null | undefined) => (list ?? []).map((u) => (typeof u === "string" ? u : u.user_id)).filter(Boolean);

/** Step 2: who's with you. */
export default function AddUsers() {
  const { direct } = useLocalSearchParams<{ direct?: string }>();
  const { userId } = useAuth();
  const { getString } = useStrings();
  const { data: picked } = useSelectedUsersQuery();
  const { data: current, isPending } = useUserVisitCurrent(userId);
  const [ids, setIds] = useState<string[]>([]);
  const update = useUpdateUserVisitAttendees();

  useEffect(() => {
    setIds(picked !== undefined && picked !== null ? idsOf(picked as any[]) : idsOf(current?.attendees));
  }, [picked, current?.id]);

  if (isPending) return <Loading />;
  const save = () => {
    if (!current?.id) return;
    update.mutate(
      { visitId: current.id, newAttendeeIds: ids },
      {
        onSuccess: () => (direct ? router.replace("/") : router.push("/add-drink")),
        onError: (e: any) => toast(friendlyError(e, t("Couldn't save. Try again.")), "error"),
      },
    );
  };
  const pick = () => router.push({ pathname: "/searchUsers", params: { user_ids: ids } });

  return (
    <div className="page flow">
      <h1 className="flow-title">{getString("home.actions.users.title")}</h1>
      <div className="stack-sm">
        <p className="field-label">{getString(ids.length ? "home.actions.users.label" : "home.actions.users.label_empty")}</p>
        <div className="row">
          {ids.length ? <button type="button" className="plain-btn" onClick={pick} aria-label={t("Change who's with you")}><AvatarGroup userIds={ids} size={44} /></button> : null}
          <button type="button" className="icon-btn icon-btn--filled" onClick={pick} aria-label={t("Add people")}><i className="fa-solid fa-plus" aria-hidden="true" /></button>
        </div>
      </div>

      <Groups ids={ids} setIds={setIds} />

      <div className="flow-foot">
        <Button block loading={update.isPending} onClick={save}>
          {getString(ids.length ? "home.actions.users.button" : "home.actions.users.button_empty")}
        </Button>
      </div>
    </div>
  );
}

function Groups({ ids, setIds }: { ids: string[]; setIds: (v: string[]) => void }) {
  const { userId } = useAuth();
  const { data, isPending } = useFriendGroupsByUser(userId);
  const groups: any[] = data ?? [];
  return (
    <section className="section" aria-labelledby="groups-title">
      <div className="section-head">
        <h2 className="section-title" id="groups-title">{t("Your groups")}</h2>
        <Link href="/groups" className="section-link">{groups.length ? "Manage" : "Add a group"}</Link>
      </div>
      {isPending ? <SkeletonList rows={2} height={72} /> : groups.length === 0 ? (
        <p className="muted">{t("Save the friends you go out with as a group to add them in one tap.")}</p>
      ) : (
        <ul className="list list--cards">
          {groups.map((g) => {
            const on = arraysEqual(ids, g.friend_ids);
            return (
              <li key={g.id}>
                <button type="button" className="group-pick" aria-pressed={on} onClick={() => setIds(on ? [] : g.friend_ids)}>
                  <span className="bold">{g.title}</span>
                  <AvatarGroup userIds={g.friend_ids} size={30} max={10} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
