/** A language's flag: an emoji, or Marseille's, which has none (blue cross on white, drawn at the emojis' size). */
export default function Flag({ of }: { of: { value: string; flag: string } }) {
  if (of.value !== "mrs") return <span aria-hidden="true">{of.flag}</span>;
  return <svg className="flag" viewBox="0 0 900 600" aria-hidden="true"><path fill="#fff" d="M0 0h900v600H0" /><path fill="#38a6d8" d="M0 225h900v150H0M375 0h150v600H375" /></svg>;
}
