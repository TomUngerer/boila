import { useCountryList } from "@/api/countries";
import { useSelectedCountryQuery } from "@/api/selected";
import SimplePicker from "../../../ui/SimplePicker";
import { t } from "../../../ui/i18n";

export default function SearchCountries() {
  const { data = [], isPending } = useCountryList();
  const { data: cur } = useSelectedCountryQuery();
  return <SimplePicker selectKey="country" items={data as any[]} loading={isPending} empty="No countries." label={t("Search countries")} current={(cur as any)?.id} />;
}
