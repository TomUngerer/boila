import { useDrink, useUpdateDrink } from "@/api/drinks";
import { router, useLocalSearchParams } from "../../../../../router";
import DrinkForm from "../../../../../ui/DrinkForm";
import { Loading } from "../../../../../ui/State";
import { toast } from "../../../../../ui/toast";
import { t } from "../../../../../ui/i18n";

export default function EditDrink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: drink, isPending } = useDrink(Number(id));
  const update = useUpdateDrink(Number(id));
  if (isPending) return <Loading />;
  return <DrinkForm draftKey={`drink-${id}`} drink={drink} title={t("Edit drink")} submitLabel={t("Save changes")} busy={update.isPending} onSubmit={async (data) => {
    await update.mutateAsync(data);
    toast(t("Drink updated"));
    router.back();
  }} />;
}
