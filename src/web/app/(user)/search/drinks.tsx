import { useQueryClient } from "@tanstack/react-query";
import { useSelectedLocationQuery } from "@/api/selected";
import { router } from "../../../router";
import { DrinkPicker } from "../../../ui/pickers";

/** Pick a drink for a past visit: what this bar serves first, then everything. */
export default function SearchDrinks() {
  const queryClient = useQueryClient();
  const { data: location } = useSelectedLocationQuery();
  return (
    <div className="page picker">
      <DrinkPicker location={location} onPick={(d) => { queryClient.setQueryData(["selected", "drink"], d); router.back(); }} />
    </div>
  );
}
