/** Add or correct a place: details, then opening hours and happy hours. */
import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useInsertLocation, useLocation, useUpdateLocation } from "@/api/locations";
import { useLocationHappyHours, useLocationOpeningHours, useUpdateLocationHappyHours, useUpdateLocationOpeningHours } from "@/api/locations/location_hours";
import { useSelectedHappyHoursQuery, useSelectedLocationTypeQuery, useSelectedOpeningHoursQuery } from "@/api/selected";
import formatOpeningDays from "@/helpers/formatOpeningDays";
import useStrings from "@/constants/strings";
import { isValidInstagram, isValidPostcode, isValidWebsite } from "@/helpers/formValidations";
import { router } from "../router";
import Button from "./Button";
import { PickerField, TextField } from "./Field";
import Icon from "./Icon";
import { Loading } from "./State";
import { useDraft } from "./draft";
import { toast } from "./toast";
import { t } from "./i18n";
import { friendlyError } from "./errors";

type Info = { name: string; address: string; postcode: string; city: string; wifi: string; website: string; instagram: string; loaded: boolean };
const EMPTY: Info = { name: "", address: "", postcode: "13001", city: "Marseille", wifi: "", website: "", instagram: "", loaded: false };
const hhmm = (s: string) => format(new Date(`1991-06-09T${s}`), "HH:mm");

export default function LocationForm({ locationId = null }: { locationId?: number | null }) {
  const isNew = locationId === null;
  const queryClient = useQueryClient();
  const { getString } = useStrings();
  const key = `location-${locationId ?? "new"}`;
  const [d, set, clear] = useDraft<Info>(key, () => EMPTY);
  const { data: loc, isPending } = useLocation(locationId as any);
  const { data: oh } = useLocationOpeningHours(locationId as any);
  const { data: hh } = useLocationHappyHours(locationId as any);
  const { data: type } = useSelectedLocationTypeQuery();
  const { data: opening = [] } = useSelectedOpeningHoursQuery();
  const { data: happy = [] } = useSelectedHappyHoursQuery();
  const insert = useInsertLocation();
  const update = useUpdateLocation(locationId);
  const saveOpening = useUpdateLocationOpeningHours();
  const saveHappy = useUpdateLocationHappyHours();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const init = useRef(false);

  useEffect(() => {
    if (init.current || d.loaded) return;
    if (isNew) {
      init.current = true;
      set({ ...EMPTY, loaded: true });
      queryClient.setQueryData(["selected", "opening", "hours"], []);
      queryClient.setQueryData(["selected", "happy", "hours"], []);
      queryClient.setQueryData(["selected", "location_type"], null);
    } else if (loc && oh && hh) {
      init.current = true;
      const l: any = loc;
      set({ name: l.name ?? "", address: l.address ?? "", postcode: l.postcode ?? "", city: l.city ?? "", wifi: l.wifi ?? "", website: l.website ?? "", instagram: l.instagram ?? "", loaded: true });
      queryClient.setQueryData(["selected", "opening", "hours"], oh);
      queryClient.setQueryData(["selected", "happy", "hours"], hh);
      if (!type) queryClient.setQueryData(["selected", "location_type"], l.type ?? null);
    }
  }, [loc, oh, hh]);

  if (!isNew && isPending) return <Loading />;
  const ty: any = type;
  const f = (k: keyof Info) => (e: { target: { value: string } }) => { set({ [k]: e.target.value } as any); setError(""); };
  const finish = () => {
    clear();
    for (const k of [["opening", "hours"], ["happy", "hours"]]) queryClient.setQueryData(["selected", ...k], []);
    queryClient.setQueryData(["selected", "location_type"], null);
  };
  const removeHour = (kind: "opening" | "happy", h: any) => queryClient.setQueryData(["selected", kind, "hours"], (kind === "opening" ? opening : happy).filter((x: any) => x !== h));

  const submit = async () => {
    if (!d.name.trim()) return setError("Enter the place's name.");
    if (!ty) return setError("Choose what kind of place it is.");
    if (!d.address.trim()) return setError("Enter the street address.");
    if (d.postcode && !isValidPostcode(d.postcode)) return setError("That postcode doesn't look French (5 digits).");
    if (d.website && !isValidWebsite(d.website).isValid) return setError("Websites start with https://");
    if (d.instagram && !isValidInstagram(d.instagram.replace(/^@/, "")).isValid) return setError("That Instagram handle doesn't look right.");
    setBusy(true);
    setError("");
    try {
      const l: any = loc;
      let coords = { latitude: l?.latitude, longitude: l?.longitude };
      if (isNew || d.address !== l?.address || d.postcode !== l?.postcode || d.city !== l?.city) {
        const q = `${d.address}, ${d.postcode} ${d.city}`;
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, { headers: { Accept: "application/json" } });
        const hits = res.ok ? await res.json() : [];
        if (!hits?.length) throw new Error("We couldn't find that address on the map. Check the street and postcode.");
        coords = { latitude: Number(hits[0].lat), longitude: Number(hits[0].lon) };
      }
      const data: any = { name: d.name.trim(), type: ty.id, address: d.address.trim(), postcode: d.postcode.trim(), city: d.city.trim(), wifi: d.wifi.trim(), website: d.website.trim(), instagram: d.instagram.trim().replace(/^@/, ""), ...coords };
      const hours = (xs: any[]) => xs.map((x) => ({ open_time: x.open_time, close_time: x.close_time, days: x.days }));
      let id = locationId;
      if (isNew) id = ((await insert.mutateAsync(data)) as any)?.id;
      else await update.mutateAsync(data);
      if (!id) throw new Error("Couldn't save the place.");
      await Promise.all([saveOpening.mutateAsync({ id, data: hours(opening as any[]) }), saveHappy.mutateAsync({ id, data: hours(happy as any[]) })]);
      await queryClient.invalidateQueries({ queryKey: ["locations"] });
      finish();
      toast(isNew ? "Place added" : "Place updated");
      isNew ? router.replace(`/locations/${id}`) : router.back();
    } catch (e: any) {
      setError(friendlyError(e, t("Couldn't save the place.")));
    } finally {
      setBusy(false);
    }
  };

  const Hours = ({ kind, title, rows }: { kind: "opening" | "happy"; title: string; rows: any[] }) => {
    const taken = rows.flatMap((r) => r.days).length;
    return (
      <section className="field">
        <span className="field-label">{title}</span>
        {rows.length ? (
          <ul className="list list--card">
            {rows.map((h, i) => (
              <li key={i} className="item">
                <span className="item-body"><span className="item-title">{formatOpeningDays(h.days, getString)}</span><span className="item-sub">{hhmm(h.open_time)} – {hhmm(h.close_time)}</span></span>
                <button type="button" className="icon-btn" aria-label={`Remove ${formatOpeningDays(h.days, getString)}`} onClick={() => removeHour(kind, h)}><Icon name="trash" size={14} /></button>
              </li>
            ))}
          </ul>
        ) : null}
        {taken < 7 ? <button type="button" className="slot" onClick={() => router.push(kind === "opening" ? "/locations/edit-hours" : "/locations/edit-happy-hours")}><Icon name="plus" /> {t("Add times")}</button> : null}
      </section>
    );
  };

  return (
    <form className="page page--wide" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h1 className="flow-title" style={{ marginBottom: 16 }}>{isNew ? "New place" : "Edit place"}</h1>
      <div className="split">
        <div className="stack">
          <TextField label={t("Name")} value={d.name} onChange={f("name")} placeholder={t("Place name")} autoComplete="off" required />
          <PickerField label={t("Kind of place")} value={ty?.name} placeholder={t("Select type")} onClick={() => router.push("/searchLocationTypes")} />
          <TextField label={t("Street address")} value={d.address} onChange={f("address")} placeholder="1 Quai du Port" autoComplete="street-address" required />
          <div className="grid grid--2">
            <TextField label={t("Postcode")} value={d.postcode} onChange={f("postcode")} inputMode="numeric" autoComplete="postal-code" />
            <TextField label={t("City")} value={d.city} onChange={f("city")} autoComplete="address-level2" />
          </div>
          <TextField label={t("Wifi password")} hint={t("Optional")} value={d.wifi} onChange={f("wifi")} autoComplete="off" />
          <TextField label={t("Website")} hint={t("Optional")} value={d.website} onChange={f("website")} type="url" placeholder="https://example.com" />
          <TextField label="Instagram" hint={t("Optional")} value={d.instagram} onChange={f("instagram")} placeholder="handle" autoComplete="off" />
        </div>
        <div className="stack">
          <Hours kind="opening" title={t("Opening hours")} rows={opening as any[]} />
          <Hours kind="happy" title="Happy hours" rows={happy as any[]} />
        </div>
      </div>
      {error ? <p className="notice notice--error" role="alert" style={{ marginTop: 16 }}>{error}</p> : null}
      <div className="flow-foot btn-row">
        <Button variant="light" onClick={() => { finish(); router.back(); }}>{t("Cancel")}</Button>
        <Button type="submit" loading={busy}>{isNew ? "Add place" : "Save changes"}</Button>
      </div>
    </form>
  );
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Pick days and a time range; appends to ["selected", kind, "hours"]. */
export function HoursEditor({ kind }: { kind: "opening" | "happy" }) {
  const queryClient = useQueryClient();
  const qk = ["selected", kind, "hours"];
  const rows = (queryClient.getQueryData<any[]>(qk) ?? []) as any[];
  const taken = new Set(rows.flatMap((r) => r.days));
  const [open, setOpen] = useState(kind === "opening" ? "18:00" : "17:00");
  const [close, setClose] = useState(kind === "opening" ? "00:00" : "20:00");
  const [days, setDays] = useState<number[]>([]);
  const [error, setError] = useState("");
  const toggle = (n: number) => setDays((xs) => (xs.includes(n) ? xs.filter((x) => x !== n) : [...xs, n]));
  const submit = () => {
    if (!open || !close) return setError("Enter both times.");
    if (!days.length) return setError("Choose at least one day.");
    queryClient.setQueryData(qk, [...rows, { open_time: `${open}:00`, close_time: `${close}:00`, days: [...days].sort() }]);
    router.back();
  };
  return (
    <form className="page flow" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="grid grid--2">
        <label className="field"><span className="field-label">{kind === "opening" ? "Opens" : "Starts"}</span><input className="input" type="time" value={open} onChange={(e) => setOpen(e.target.value)} required /></label>
        <label className="field"><span className="field-label">{kind === "opening" ? "Closes" : "Ends"}</span><input className="input" type="time" value={close} onChange={(e) => setClose(e.target.value)} required /></label>
      </div>
      <fieldset className="field">
        <legend className="field-label">{t("On these days")}</legend>
        <div className="row-wrap">
          {DAYS.map((name, i) => {
            const n = i + 1;
            return <button key={n} type="button" className="chip" aria-pressed={days.includes(n)} disabled={taken.has(n)} onClick={() => toggle(n)} title={taken.has(n) ? "Already has times" : undefined}>{name}</button>;
          })}
        </div>
      </fieldset>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <div className="flow-foot"><Button type="submit" block>{t("Add times")}</Button></div>
    </form>
  );
}
