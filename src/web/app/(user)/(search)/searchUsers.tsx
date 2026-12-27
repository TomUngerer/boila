import { useQueryClient } from "@tanstack/react-query";
import useUserSearch from "@/api/searches/userSearch";
import { useAuth } from "@/providers/AuthProvider";
import { router } from "../../../router";
import BigButton from "../../../ui/BigButton";
import { UserPicker } from "../../../ui/pickers";
import { t } from "../../../ui/i18n";

/** Pick the people for a past visit or a group: confirming hands them back. */
export default function SearchUsers() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const search = useUserSearch(userId!);
  return (
    <div className="page flow picker">
      <UserPicker search={search} />
      <div className="flow-foot step-foot">
        <BigButton onClick={() => { queryClient.setQueryData(["selected", "users"], search.selectedUserIds); router.back(); }}>{t("Confirm")}</BigButton>
      </div>
    </div>
  );
}
