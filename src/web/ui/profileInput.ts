/** The sign-up profile (name, username, date of birth): its shape and checks. */
import { isValidFirstName, isValidLastName, isValidUsername } from "@/helpers/formValidations";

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
