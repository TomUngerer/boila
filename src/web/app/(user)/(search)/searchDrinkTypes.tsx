import { useQueryClient } from "@tanstack/react-query";
import { useDrinkTypeList } from "@/api/drinks/drink_type";
import { useSelectedDrinkTypeQuery } from "@/api/selected";
import useStrings from "@/constants/strings";
import SimplePicker from "../../../ui/SimplePicker";

export default function SearchDrinkTypes() {
  const { getString } = useStrings();
  const { data = [], isPending } = useDrinkTypeList();
  const { data: cur } = useSelectedDrinkTypeQuery();
  return <SimplePicker selectKey="drink_type" items={data as any[]} loading={isPending} empty={getString("search.drink_types.no_types")} current={(cur as any)?.id} />;
}
