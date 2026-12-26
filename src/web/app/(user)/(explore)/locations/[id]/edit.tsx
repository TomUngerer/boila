import { useLocalSearchParams } from "../../../../../router";
import LocationForm from "../../../../../ui/LocationForm";
export default function EditLocation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LocationForm locationId={Number(id)} />;
}
