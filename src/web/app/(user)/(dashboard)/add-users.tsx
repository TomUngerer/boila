import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useUpdateUserVisitAttendees } from "@/api/visits/visit_attendees";
import { useUserVisitCurrent } from "@/api/visits";
import { useSelectedUsersQuery } from "@/api/selected";
import { useFriendGroupsByUser } from "@/api/groups";
import { arraysEqual } from "@/helpers/arraysEqual";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, useLocalSearchParams } from "../../../router";
import BigButton from "../../../ui/BigButton";
import Step from "../../../ui/Step";
import Steps from "../../../ui/Steps";
import { haptic } from "../../../ui/haptics";
import AvatarGroup from "../../../ui/AvatarGroup";
import { Loading } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";
import { friendlyError } from "../../../ui/errors";

const idsOf = (list: any[] | null | undefined) => (list ?? []).map((u) => (typeof u === "string" ? u : u.user_id)).filter(Boolean);

/** Step 2: who's with you. */
export default function AddUsers() {
  const { direct } = useLocalSearchParams<{ direct?: string }>();
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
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
        onSuccess: () => (direct ? router.home() : router.replace("/add-drink")),
        onError: (e: any) => toast(friendlyError(e, t("Couldn't save. Try again.")), "error"),
      },
    );
  };
  // The list saves and moves on by itself: nobody confirms the same people twice.
  const pick = () => {
    queryClient.setQueryData(["selected", "users"], ids);
    router.push({ pathname: "/searchUsers", params: { then: direct ? "home" : "drink" } });
  };

  return (
    <Step
      title={getString("home.actions.users.title")}
      steps={<Steps at={1} friends={ids.length} />}
      cancel
      foot={<BigButton tone={ids.length ? "ink" : "grey"} loading={update.isPending} onClick={save}>{getString(ids.length || current?.attendees?.length ? "home.actions.users.button" : "home.actions.users.button_empty")}</BigButton>}
    >
      {ids.length ? <span className="step-faces"><AvatarGroup userIds={ids} size={44} max={5} /></span> : null}
      {ids.length
        ? <BigButton tone="tint" onClick={pick} sub={t("change")} label={t("Change who's with you")}>{ids.length === 1 ? t("1 person") : t("%{n} people", { n: ids.length })}</BigButton>
        : <BigButton onClick={pick}>{t("Add people")}</BigButton>}
      <Groups ids={ids} setIds={setIds} />
    </Step>
  );
}

function Groups({ ids, setIds }: { ids: string[]; setIds: (v: string[]) => void }) {
  const { userId } = useAuth();
  const { data, isPending } = useFriendGroupsByUser(userId);
  if (isPending) return null;
  const groups: any[] = data ?? [];
  if (!groups.length) return <p className="step-note">{t("Always the same crew?")} <Link href="/groups">{t("Make a group")}</Link></p>;
  return (
    <section className="step-body" aria-label={t("Your groups")}>
      {groups.map((g) => {
        const on = arraysEqual(ids, g.friend_ids);
        return (
          <button key={g.id} type="button" className="big big--group" data-tone="paper" aria-pressed={on} onClick={() => { haptic(); setIds(on ? [] : g.friend_ids); }}>
            <span className="ellipsis">{g.title}</span>
            <AvatarGroup userIds={g.friend_ids} size={30} max={4} />
          </button>
        );
      })}
      <p className="step-note"><Link href="/groups">{t("Manage groups")}</Link></p>
    </section>
  );
}
