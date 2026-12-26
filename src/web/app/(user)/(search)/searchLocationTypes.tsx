import { useLocationTypeList } from "@/api/locations/location_type";
import { useSelectedLocationTypeQuery } from "@/api/selected";
import { useIsAdmin } from "@/api/me";
import useStrings from "@/constants/strings";
import { Link } from "../../../router";
import SimplePicker from "../../../ui/SimplePicker";

export default function SearchLocationTypes() {
  const { getString } = useStrings();
  const { data = [], isPending } = useLocationTypeList();
  const { data: cur } = useSelectedLocationTypeQuery();
  const { data: isAdmin } = useIsAdmin();
  return <SimplePicker selectKey="location_type" items={data as any[]} loading={isPending} empty={getString("search.location_types.no_types")} current={(cur as any)?.id}
    footer={isAdmin ? <p className="center">{getString("search.not_in_the_list")} <Link href="/new-location-type" className="link">{getString("search.add_it")}</Link></p> : null} />;
}
