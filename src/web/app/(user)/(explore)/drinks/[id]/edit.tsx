import { useDrink } from "@/api/drinks";
import { useMyEdit, useSubmitEdit } from "@/api/edits";
import { useIsAdmin } from "@/api/me";
import { router, useLocalSearchParams } from "../../../../../router";
import DrinkForm from "../../../../../ui/DrinkForm";
import { Loading } from "../../../../../ui/State";
import { editSent } from "../../../../../ui/editSent";
import { t } from "../../../../../ui/i18n";

export default function EditDrink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: drink, isPending } = useDrink(Number(id));
  const { data: isAdmin } = useIsAdmin();
  // What you suggested already and is still waiting: the form carries on from there.
  const { data: mine, isPending: loadingMine } = useMyEdit("drink", Number(id));
  const submit = useSubmitEdit("drink", Number(id));
  if (isPending || loadingMine) return <Loading />;
  return <DrinkForm draftKey={`drink-${id}`} drink={{ ...drink, ...mine }} title={t(isAdmin ? "Edit drink" : "Suggest a change")} submitLabel={t(isAdmin ? "Save changes" : "Suggest this change")} busy={submit.isPending} onSubmit={async (data) => {
    editSent(await submit.mutateAsync(data), t("Drink updated"));
    router.back();
  }} />;
}
