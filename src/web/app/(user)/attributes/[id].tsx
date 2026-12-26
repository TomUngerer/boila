import { useAttribute } from "@/api/attributes/attributes";
import { router, Screen, useLocalSearchParams } from "../../../router";
import Button from "../../../ui/Button";
import { Empty, Loading } from "../../../ui/State";
import { t } from "../../../ui/i18n";

/** What an amenity icon means. */
export default function Attribute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: a, isPending } = useAttribute(Number(id));
  return (
    <>
      <Screen options={{ title: a?.name ?? "", headerTitleAlign: "center" }} />
      {isPending ? <Loading /> : !a ? <div className="page"><Empty title={t("Unknown amenity.")} /></div> : (
        <div className="page stack center attribute">
          <i className={`fa-solid fa-${a.icon || "question"}`} aria-hidden="true" style={{ fontSize: 72 }} />
          <h1 className="detail-title">{a.name}</h1>
          {a.description ? <p className="muted">{a.description}</p> : null}
          <Button variant="light" onClick={() => router.back()}>{t("Go back")}</Button>
        </div>
      )}
    </>
  );
}
