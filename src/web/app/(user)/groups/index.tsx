import { useQueryClient } from "@tanstack/react-query";
import { useFriendGroupsByUser } from "@/api/groups";
import { useAuth } from "@/providers/AuthProvider";
import { router } from "../../../router";
import AvatarGroup from "../../../ui/AvatarGroup";
import Icon from "../../../ui/Icon";
import PressButton from "../../../ui/PressButton";
import { SkeletonList } from "../../../ui/State";
import { t } from "../../../ui/i18n";

const MAX = 5;

/** Up to five saved groups of friends for quick check-ins. */
export default function Groups() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const { data: groups = [], isPending } = useFriendGroupsByUser(userId);
  const open = (g: any) => { queryClient.setQueryData(["selected", "users"], g.friend_ids || []); router.push({ pathname: "/groups/edit", params: { id: g.id } }); };
  const add = () => { queryClient.setQueryData(["selected", "users"], []); queryClient.removeQueries({ queryKey: ["draft", "group-new"] }); router.push("/groups/new"); };
  return (
    <div className="page groups">
      <p className="muted">{t("Add a whole group to a visit in one tap. You can keep up to %{n}.", { n: MAX })}</p>
      {isPending ? <SkeletonList rows={2} /> : (
        <ul className="group-list">
          {(groups as any[]).map((g) => {
            const n = g.friend_ids?.length ?? 0;
            return (
              <li key={g.id}>
                <PressButton className="visit-row group-row" onClick={() => open(g)}>
                  <span className="visit-row-body">
                    <span className="visit-row-name">{g.title}</span>
                    <span className="visit-row-sub">{n === 1 ? t("1 person") : t("%{n} people", { n })}</span>
                  </span>
                  <AvatarGroup userIds={g.friend_ids ?? []} size={36} max={n > 3 ? 2 : 3} />
                  <span className="visit-row-edit"><Icon name="angle-right" /></span>
                </PressButton>
              </li>
            );
          })}
        </ul>
      )}
      {!isPending && groups.length < MAX ? <PressButton className="slot" onClick={add}><Icon name="plus" /> {t("New group")}</PressButton> : null}
    </div>
  );
}
