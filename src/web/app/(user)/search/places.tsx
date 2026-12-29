import { useAddToMenu } from "@/api/menus";
import { useSetSelectedLocation } from "@/api/selected";
import { router, useLocalSearchParams } from "../../../router";
import { friendlyError } from "../../../ui/errors";
import { LocationPicker } from "../../../ui/pickers";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";

/** Pick a location for a past visit or a crawl. With `drink`: say where that drink is served. */
export default function SearchLocations() {
  const select = useSetSelectedLocation();
  const add = useAddToMenu();
  const { includeHome, drink } = useLocalSearchParams<{ includeHome?: string; drink?: string }>();
  const pick = async (l: { id: number; name: string }) => {
    if (!drink) { select(l); return router.back(); }
    if (add.isPending) return;
    try {
      await add.mutateAsync({ place: l.id, drinks: [Number(drink)] });
      toast(t("%{name} added", { name: l.name }));
      router.back();
    } catch (e) {
      toast(friendlyError(e, t("Couldn't save. Try again.")), "error");
    }
  };
  return (
    <div className="page picker">
      <LocationPicker home={includeHome !== "isFalse"} inStep={!!drink} onPick={pick} />
    </div>
  );
}
