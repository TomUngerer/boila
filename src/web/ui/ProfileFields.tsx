/** Name, username and date of birth: shared by sign-up and "One last step". */
import { useMemo } from "react";
import { isValidFirstName, isValidLastName, isValidUsername } from "@/helpers/formValidations";
import useStrings from "@/constants/strings";
import { TextField } from "./Field";
import { t } from "./i18n";

export type ProfileInput = { firstName: string; lastName: string; username: string; dob: string };
export const EMPTY_PROFILE: ProfileInput = { firstName: "", lastName: "", username: "", dob: "" };

export function maxDob() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
}

/** Returns an error message, or null when everything is fine. */
export function checkProfile(p: ProfileInput, taken: string[] = []): string | null {
  for (const r of [isValidFirstName(p.firstName.trim()), isValidLastName(p.lastName.trim()), isValidUsername(p.username.trim(), taken)]) if (!r.isValid) return r.message;
  if (!p.dob) return "Enter your date of birth.";
  if (p.dob > maxDob()) return "You must be at least 18 years old.";
  return null;
}

export default function ProfileFields({ value, onChange }: { value: ProfileInput; onChange: (p: Partial<ProfileInput>) => void }) {
  const { getString } = useStrings();
  const max = useMemo(maxDob, []);
  return (
    <>
      <div className="grid grid--2">
        <TextField label={getString("auth.sign_up.first_name_label")} value={value.firstName} onChange={(e) => onChange({ firstName: e.target.value })} placeholder={getString("auth.sign_up.first_name_placeholder")} autoComplete="given-name" autoCapitalize="words" required />
        <TextField label={getString("auth.sign_up.last_name_label")} value={value.lastName} onChange={(e) => onChange({ lastName: e.target.value })} placeholder={getString("auth.sign_up.last_name_placeholder")} autoComplete="family-name" autoCapitalize="words" required />
      </div>
      <TextField label={getString("auth.sign_up.username_label")} hint={t("Letters, numbers, dots and underscores")} value={value.username} onChange={(e) => onChange({ username: e.target.value.toLowerCase().replace(/\s/g, "") })} placeholder={getString("auth.sign_up.username_placeholder")} autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      <TextField label={getString("auth.sign_up.dob_label")} hint={getString("auth.sign_up.dob_instructions")} type="date" value={value.dob} max={max} min="1900-01-01" onChange={(e) => onChange({ dob: e.target.value })} autoComplete="bday" required />
    </>
  );
}
