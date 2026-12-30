/** Name, username and date of birth: shared by sign-up and "One last step". */
import { EXACT } from "./exact";
import { useMemo } from "react";
import useStrings from "@/constants/strings";
import { TextField } from "./Field";
import BirthField from "./BirthField";
import { t } from "./i18n";
import { maxDob, type ProfileErrors, type ProfileInput } from "./profileInput";

export default function ProfileFields({ value, errors = {}, onChange }: { value: ProfileInput; errors?: ProfileErrors; onChange: (p: Partial<ProfileInput>) => void }) {
  const { getString } = useStrings();
  const max = useMemo(maxDob, []);
  const wrong = (k: keyof ProfileInput) => (errors[k] ? t(errors[k]) : undefined);
  return (
    <>
      <div className="grid grid--2">
        <TextField label={getString("auth.sign_up.first_name_label")} error={wrong("firstName")} value={value.firstName} onChange={(e) => onChange({ firstName: e.target.value })} placeholder={getString("auth.sign_up.first_name_placeholder")} spellCheck={false} autoComplete="given-name" autoCapitalize="words" required />
        <TextField label={getString("auth.sign_up.last_name_label")} error={wrong("lastName")} value={value.lastName} onChange={(e) => onChange({ lastName: e.target.value })} placeholder={getString("auth.sign_up.last_name_placeholder")} spellCheck={false} autoComplete="family-name" autoCapitalize="words" required />
      </div>
      <TextField label={getString("auth.sign_up.username_label")} error={wrong("username")} hint={t("Letters, numbers, dots and underscores")} value={value.username} onChange={(e) => onChange({ username: e.target.value.toLowerCase().replace(/\s/g, "") })} placeholder={getString("auth.sign_up.username_placeholder")} autoComplete="username" {...EXACT} required />
      <BirthField label={getString("auth.sign_up.dob_label")} error={wrong("dob")} hint={getString("auth.sign_up.dob_instructions")} value={value.dob} max={max} onChange={(dob) => onChange({ dob })} />
    </>
  );
}
