import { useDrinkSubTypeList } from "@/api/drinks/drink_type";
import { useSelectedDrinkSubTypeQuery, useSelectedDrinkTypeQuery } from "@/api/selected";
import useStrings from "@/constants/strings";
import { Link } from "../../../router";
import SimplePicker from "../../../ui/SimplePicker";
import { Empty } from "../../../ui/State";

export default function SearchDrinkSubTypes() {
  const { getString } = useStrings();
  const { data: type } = useSelectedDrinkTypeQuery();
  const { data: cur } = useSelectedDrinkSubTypeQuery();
  const { data = [], isPending } = useDrinkSubTypeList();
  const t: any = type;
  if (!t) return <div className="page picker"><Empty title={getString("search.drink_sub_types.no_drink_type_selected")} /></div>;
  const items = (data as any[]).filter((s) => s.type?.id === t.id);
  return <SimplePicker selectKey="drink_sub_type" items={items} loading={isPending} empty={getString("search.drink_sub_types.no_sub_types")} current={(cur as any)?.id}
    footer={<p className="center">{getString("search.not_in_the_list")} <Link href="/drinks/new-subtype" className="link">{getString("search.add_it")}</Link></p>} />;
}
