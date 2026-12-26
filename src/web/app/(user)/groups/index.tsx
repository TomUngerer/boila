import { useQueryClient } from "@tanstack/react-query";
import { useFriendGroupsByUser } from "@/api/groups";
import { useAuth } from "@/providers/AuthProvider";
import { router } from "../../../router";
import AvatarGroup from "../../../ui/AvatarGroup";
import Icon from "../../../ui/Icon";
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
    <div className="page stack">
      <p className="muted">Add a whole group to a check-in in one tap. You can keep up to {MAX}.</p>
      {isPending ? <SkeletonList rows={2} /> : (
        <ul className="list list--cards">
          {(groups as any[]).map((g) => (
            <li key={g.id}>
              <button type="button" className="item" onClick={() => open(g)}>
                <span className="item-body"><span className="item-title">{g.title}</span><span className="item-sub">{g.friend_ids?.length ?? 0} people</span></span>
                <AvatarGroup userIds={g.friend_ids ?? []} size={32} max={3} />
                <Icon name="angle-right" className="muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {groups.length < MAX ? <button type="button" className="slot" onClick={add}><Icon name="plus" /> {t("New group")}</button> : null}
    </div>
  );
}
