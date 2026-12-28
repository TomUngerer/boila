import { useQueryClient } from "@tanstack/react-query";
import { useInsertDrink } from "@/api/drinks";
import { router } from "../../../../router";
import DrinkForm from "../../../../ui/DrinkForm";
import { toast } from "../../../../ui/toast";
import { t } from "../../../../ui/i18n";

/** Add a drink that isn't in the list, then log it. */
export default function NewDrink() {
  const queryClient = useQueryClient();
  const insert = useInsertDrink();
  return <DrinkForm draftKey="drink-new" title={t("New drink")} submitLabel={t("Add drink")} busy={insert.isPending} onSubmit={async (data) => {
    const r: any = await insert.mutateAsync(data);
    queryClient.setQueryData(["selected", "drink"], { id: r?.id, name: r?.name ?? data.name, alcohol_percentage: data.alcohol_percentage });
    toast(t("%{name} added", { name: data.name }));
    router.replace("/check-in/drink");
  }} />;
}
