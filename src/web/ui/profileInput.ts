/** The sign-up profile (name, username, date of birth): its shape and checks. */
import { isValidFirstName, isValidLastName, isValidUsername } from "@/helpers/formValidations";

export type ProfileInput = { firstName: string; lastName: string; username: string; dob: string };
export const EMPTY_PROFILE: ProfileInput = { firstName: "", lastName: "", username: "", dob: "" };

export function maxDob() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
}

export type ProfileErrors = Partial<Record<keyof ProfileInput, string>>;

/** What's wrong with each field, to say beside it; empty when everything is fine. */
export function profileErrors(p: ProfileInput): ProfileErrors {
  const errors: ProfileErrors = {};
  const first = isValidFirstName(p.firstName.trim()), last = isValidLastName(p.lastName.trim()), username = isValidUsername(p.username.trim(), []);
  if (!first.isValid) errors.firstName = first.message;
  if (!last.isValid) errors.lastName = last.message;
  if (!username.isValid) errors.username = username.message;
  if (!p.dob) errors.dob = "Enter your date of birth.";
  else if (p.dob > maxDob()) errors.dob = "You must be at least 18 years old.";
  return errors;
}

/** Once the errors are drawn: to the first field that has one. */
export const toFirstError = (form: HTMLElement | null) => requestAnimationFrame(() => {
  const field = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
  field?.focus({ preventScroll: true });
  field?.scrollIntoView({ block: "center" });
});

/**
 * A free username made from a name: "Éloïse Le Goff" gives eloiselegoff, then eloiselegoff1, eloiselegoff2…
 * Nothing when the name can't make one (another alphabet, too short, rude) or too many are taken.
 */
export async function suggestUsername(name: string, isTaken: (username: string) => Promise<boolean>) {
  const base = name.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 20);
  if (!isValidUsername(base).isValid) return "";
  for (let n = 0; n < 30; n++) {
    const end = n ? String(n) : "", username = base.slice(0, 20 - end.length) + end;
    if (!(await isTaken(username))) return username;
  }
  return "";
}
