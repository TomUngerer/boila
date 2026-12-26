import { useInsertFriendGroup } from "@/api/groups";
import { router } from "../../../router";
import GroupForm from "../../../ui/GroupForm";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";

export default function NewGroup() {
  const insert = useInsertFriendGroup();
  return <GroupForm draftKey="group-new" submitLabel={t("Create group")} busy={insert.isPending} onSubmit={(d) => insert.mutate(d, { onSuccess: () => { toast(t("Group created")); router.back(); } })} />;
}
