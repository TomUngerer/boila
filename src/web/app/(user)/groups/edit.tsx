import { useState } from "react";
import { useDeleteFriendGroup, useFriendGroup, useUpdateFriendGroup } from "@/api/groups";
import { router, useLocalSearchParams } from "../../../router";
import Button from "../../../ui/Button";
import GroupForm from "../../../ui/GroupForm";
import Sheet from "../../../ui/Sheet";
import { Empty, Loading } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";

export default function EditGroup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: group, isLoading } = useFriendGroup(id);
  const update = useUpdateFriendGroup(id);
  const del = useDeleteFriendGroup();
  const [confirm, setConfirm] = useState(false);
  if (isLoading) return <Loading />;
  if (!group) return <div className="page"><Empty title={t("This group doesn't exist any more.")} /></div>;
  return (
    <>
      <GroupForm
        draftKey={`group-${id}`}
        initial={{ title: group.title ?? "", friend_ids: group.friend_ids ?? [] }}
        submitLabel={t("Save changes")}
        busy={update.isPending}
        onSubmit={(d) => update.mutate(d, { onSuccess: () => { toast(t("Group updated")); router.back(); } })}
        danger={<Button variant="danger" onClick={() => setConfirm(true)}>{t("Delete group")}</Button>}
      />
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={`Delete “${group.title}”?`}>
        <p>{t("The people in it stay your friends.")}</p>
        <div className="btn-row">
          <Button variant="light" onClick={() => setConfirm(false)}>{t("Cancel")}</Button>
          <Button variant="danger" loading={del.isPending} onClick={() => del.mutate(id!, { onSuccess: () => { toast(t("Group deleted")); router.back(); } })}>{t("Delete")}</Button>
        </div>
      </Sheet>
    </>
  );
}
