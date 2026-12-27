import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNearbyLocations } from "@/api/locations/nearby_locations";
import { useInsertUserVisit, useUpdateUserVisit, useUserVisitCurrent } from "@/api/visits";
import { useSelectedLocationQuery } from "@/api/selected";
import { calculateExpireTime } from "@/helpers/calculateExpireTime";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router } from "../../../router";
import { t, currentLang } from "../../../ui/i18n";
import { friendlyError } from "../../../ui/errors";
import BigButton from "../../../ui/BigButton";
import Step from "../../../ui/Step";
import Steps from "../../../ui/Steps";
import { Checkbox } from "../../../ui/Field";
import { haptic } from "../../../ui/haptics";

/** Step 1 of a check-in: where you are. */
export default function AddLocation() {
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const { data: current } = useUserVisitCurrent(userId);
  const { data: selected } = useSelectedLocationQuery();
  const here = current?.location;
  const { data: nearby } = useNearbyLocations(2);
  const insert = useInsertUserVisit();
  const update = useUpdateUserVisit();
  const loading = insert.isPending || update.isPending;

  function checkIn(locationId: number | null) {
    setError(null);
    if (loading) return;
    if (!locationId) return setError(t("Choose a place first."));
    const now = new Date();
    const fields = { timestamp: now, location_id: locationId, expires: calculateExpireTime(now), is_private_session: isPrivate };
    const next = () => {
      queryClient.setQueryData(["selected", "users"], []);
      queryClient.setQueryData(["selected", "drink"], null);
      router.replace("/add-users");
    };
    const fail = (e: Error) => setError(friendlyError(e, t("Couldn't check you in. Try again.")));
    // Same bar again: update tonight's visit; a new bar: a new visit.
    if (current?.id && Number(current.location?.id) === locationId) update.mutate({ ...fields, id: current.id }, { onSuccess: next, onError: fail });
    else insert.mutate({ ...fields, user_id: userId }, {
      onSuccess: ({ id }) => {
        // What "cancel" undoes (ui/Step.tsx), until the check-in is over.
        queryClient.setQueryData<string[]>(["selected", "started"], (ids) => [...(ids ?? []), id]);
        next();
      },
      onError: fail,
    });
  }

  // When you've moved, the nearest bar is often the one you just left: suggest the next one.
  const suggestion = ((nearby as any[] | undefined) ?? []).find((l: any) => Number(l.id) !== Number(here?.id));
  const q = currentLang() === "fr" ? "\u202f?" : "?";
  const pick = () => { setError(null); router.push("/searchLocations"); };
  return (
    <Step
      title={getString(current ? "home.actions.location.new_title" : "home.actions.location.title")}
      steps={<Steps at={0} onNext={selected && Number(selected.id) !== Number(here?.id) ? () => checkIn(Number(selected.id)) : undefined} />}
      cancel
      foot={selected ? <BigButton loading={loading} onClick={() => checkIn(Number(selected.id))}>{getString("home.actions.location.button")}</BigButton> : null}
    >
      {here ? <p className="step-note">{getString("home.actions.location.moved_on")} <b>{here.name}</b>{q}</p> : null}
      {selected
        ? <BigButton tone="tint" onClick={pick} sub={t("change")}>{selected.name}</BigButton>
        : <BigButton onClick={pick}>{getString("home.actions.location.placeholder")}</BigButton>}
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <p className="step-note">{getString("home.actions.location.not_in_the_list")} <Link href="/locations/new">{getString("home.actions.location.add_it")}</Link></p>
      {suggestion && Number(suggestion.id) !== Number(selected?.id) ? (
        <button type="button" className="today-near" onClick={() => { haptic(); checkIn(Number(suggestion.id)); }} disabled={loading}>
          <span>{t("Looks like you're at")} <b>{suggestion.name}</b>{q}</span>
        </button>
      ) : null}
      <Checkbox
        label={getString("home.actions.location.hide_button")}
        checked={isPrivate}
        onChange={setIsPrivate}
        hint={isPrivate ? getString("home.actions.location.hide_instructions") : undefined}
      />
    </Step>
  );
}
