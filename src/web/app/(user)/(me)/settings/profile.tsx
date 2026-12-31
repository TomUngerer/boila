import { useEffect, useState } from "react";
import { useMe, useUpdateMe } from "@/api/me";
import { GENDERS } from "@/constants/Data";
import { isValidFirstName, isValidLastName } from "@/helpers/formValidations";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { router } from "../../../../router";
import Avatar from "../../../../ui/Avatar";
import FormFoot from "../../../../ui/FormFoot";
import { TextField } from "../../../../ui/Field";
import { SelectField } from "../../../../ui/Picks";
import Icon from "../../../../ui/Icon";
import { Loading } from "../../../../ui/State";
import { toast } from "../../../../ui/toast";
import { AVATAR_SIZE, MAX_IMAGE_BYTES, uploadSquareImage } from "../../../../ui/upload";
import { t } from "../../../../ui/i18n";
import { friendlyError } from "../../../../ui/errors";

type Units = { height: "cm" | "ft"; weight: "kg" | "lbs" };
const cmToFt = (cm: number) => { const i = Math.round(cm / 2.54); return { ft: Math.floor(i / 12), inch: i % 12 }; };

export default function Profile() {
  const { getString } = useStrings();
  const { userId } = useAuth();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [f, setF] = useState({ first: "", last: "", gender: "", heightCm: "", ft: "", inch: "", weightKg: "" });
  const [units, setUnits] = useState<Units>({ height: "cm", weight: "kg" });
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (!me) return;
    const h = me.height ? cmToFt(me.height) : null;
    setF({ first: me.f_name ?? "", last: me.l_name ?? "", gender: me.gender ?? "", heightCm: me.height ? String(me.height) : "", ft: h ? String(h.ft) : "", inch: h ? String(h.inch) : "", weightKg: me.weight ? String(me.weight) : "" });
  }, [me]);
  if (!me) return <Loading />;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setError(""); };
  const num = (s: string) => s.replace(",", ".").replace(/[^0-9.]/g, ""); // "72,5" is 72.5
  const weightShown = units.weight === "kg" ? f.weightKg : f.weightKg ? String(Math.round(Number(f.weightKg) * 2.20462)) : "";

  const save = async () => {
    const a = isValidFirstName(f.first), b = isValidLastName(f.last);
    if (!f.first || !a.isValid) return setError(t(a.message || "Enter your first name."));
    if (!f.last || !b.isValid) return setError(t(b.message || "Enter your last name."));
    const height = units.height === "cm" ? (f.heightCm ? Number(f.heightCm) : null) : f.ft ? Math.round((Number(f.ft) * 12 + Number(f.inch || 0)) * 2.54) : null;
    if (height !== null && (height < 60 || height > 251)) return setError(t("Enter a height between 60 and 251 cm."));
    const updates: any = { f_name: f.first.trim(), l_name: f.last.trim(), gender: f.gender || undefined, height, weight: f.weightKg ? Math.round(Number(f.weightKg)) : null };
    try {
      if (photo) { setUploading(true); updates.image = await uploadSquareImage(photo, AVATAR_SIZE); }
      await update.mutateAsync({ updates });
      toast(getString("settings.profile_updated"));
      router.back();
    } catch (e: any) {
      setError(friendlyError(e, t("Couldn't save. Try again.")));
    } finally {
      setUploading(false);
    }
  };
  return (
    <form className="page form" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
      <label className="avatar-pick">
        {photo ? <img src={photo} alt="" className="avatar" style={{ width: 120, height: 120 }} /> : <Avatar userId={userId} size={120} />}
        <span className="btn btn--light btn--small"><Icon name="camera" size={14} /> {getString("settings.change_avatar")}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; if (file.size > MAX_IMAGE_BYTES) return setError(t("That picture is over 20 MB.")); setPhoto(URL.createObjectURL(file)); }} />
      </label>
      <div className="grid grid--2">
        <TextField label={getString("settings.first_name_label")} value={f.first} onChange={set("first")} autoComplete="given-name" autoCapitalize="words" spellCheck={false} required />
        <TextField label={getString("settings.last_name_label")} value={f.last} onChange={set("last")} autoComplete="family-name" autoCapitalize="words" spellCheck={false} required />
      </div>
      <SelectField label={t("Gender")} value={f.gender} onChange={(gender) => { setF((x) => ({ ...x, gender })); setError(""); }}
        options={[{ value: "", label: t("Not set") }, ...GENDERS.map((g) => ({ value: g.value, label: t(g.label) }))]} />
      <fieldset className="field">
        <legend className="field-label spread grow">{t("Height")} <button type="button" className="link small" onClick={() => setUnits((u) => ({ ...u, height: u.height === "cm" ? "ft" : "cm" }))}>{t(units.height === "cm" ? "Use feet and inches" : "Use centimetres")}</button></legend>
        {units.height === "cm" ? (
          <span className="input-group"><input className="input" inputMode="numeric" aria-label={t("Height in centimetres")} value={f.heightCm} onChange={(e) => { const v = num(e.target.value); const h = v ? cmToFt(Number(v)) : null; setF((x) => ({ ...x, heightCm: v, ft: h ? String(h.ft) : "", inch: h ? String(h.inch) : "" })); }} /><span className="input-suffix">cm</span></span>
        ) : (
          <div className="grid grid--2">
            <span className="input-group"><input className="input" inputMode="numeric" aria-label={t("Feet")} value={f.ft} onChange={(e) => setF((x) => ({ ...x, ft: num(e.target.value) }))} /><span className="input-suffix">ft</span></span>
            <span className="input-group"><input className="input" inputMode="numeric" aria-label={t("Inches")} value={f.inch} onChange={(e) => setF((x) => ({ ...x, inch: num(e.target.value) }))} /><span className="input-suffix">in</span></span>
          </div>
        )}
      </fieldset>
      <fieldset className="field">
        <legend className="field-label spread grow">{t("Weight")} <button type="button" className="link small" onClick={() => setUnits((u) => ({ ...u, weight: u.weight === "kg" ? "lbs" : "kg" }))}>{t(units.weight === "kg" ? "Use pounds" : "Use kilograms")}</button></legend>
        <span className="input-group"><input className="input" inputMode="decimal" aria-label={t("Weight in %{u}", { u: units.weight })} value={weightShown} onChange={(e) => { const v = num(e.target.value); setF((x) => ({ ...x, weightKg: units.weight === "kg" ? v : v ? String(Number(v) / 2.20462) : "" })); }} /><span className="input-suffix">{units.weight}</span></span>
        <span className="field-hint">{t("Used only to estimate how drinks affect you.")}</span>
      </fieldset>
      <FormFoot error={error} label={getString("settings.button")} busy={update.isPending || uploading} />
    </form>
  );
}
