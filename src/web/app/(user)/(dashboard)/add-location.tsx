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
import Button from "../../../ui/Button";
import { Checkbox, PickerField } from "../../../ui/Field";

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
      router.push("/add-users");
    };
    const fail = (e: Error) => setError(friendlyError(e, t("Couldn't check you in. Try again.")));
    // Same bar again: update tonight's visit; a new bar: a new visit.
    if (current?.id && Number(current.location?.id) === locationId) update.mutate({ ...fields, id: current.id }, { onSuccess: next, onError: fail });
    else insert.mutate({ ...fields, user_id: userId }, { onSuccess: next, onError: fail });
  }

  // When you've moved, the nearest bar is often the one you just left: suggest the next one.
  const suggestion = ((nearby as any[] | undefined) ?? []).find((l: any) => Number(l.id) !== Number(here?.id));
  const q = currentLang() === "fr" ? "\u202f?" : "?";
  return (
    <div className="page flow">
      {here ? <p className="muted">{getString("home.actions.location.moved_on")} <b className="ink">{here.name}</b>{q}</p> : null}
      <h1 className="flow-title">{getString(current ? "home.actions.location.new_title" : "home.actions.location.title")}</h1>

      {suggestion && suggestion.id !== selected?.id ? (
        <button type="button" className="suggest" onClick={() => checkIn(Number(suggestion.id))} disabled={loading}>
          <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
          <span>{getString("home.actions.location.geo_button")} <b>{suggestion.name}</b>{q}</span>
          <b className="suggest-yes">{getString("home.actions.location.geo_button_yes")}</b>
        </button>
      ) : null}

      <PickerField
        label={getString(current ? "home.actions.location.new_label" : "home.actions.location.label")}
        value={selected?.name}
        placeholder={getString("home.actions.location.placeholder")}
        onClick={() => { setError(null); router.push("/searchLocations"); }}
      />
      <p>{getString("home.actions.location.not_in_the_list")} <Link href="/locations/new" className="link">{getString("home.actions.location.add_it")}</Link></p>

      <Checkbox
        label={getString("home.actions.location.hide_button")}
        checked={isPrivate}
        onChange={setIsPrivate}
        hint={isPrivate ? getString("home.actions.location.hide_instructions") : undefined}
      />

      <div className="flow-foot">
        {error ? <p className="field-error" role="alert">{error}</p> : null}
        {/* Only once a place is picked: a greyed-out button before that reads as broken. */}
        {selected ? (
          <Button block loading={loading} onClick={() => checkIn(Number(selected.id))}>
            {getString("home.actions.location.button")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
