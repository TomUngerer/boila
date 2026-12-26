import { Slot } from "../../router";

/** Pages the emailed links open. */
export default function EmailLinkLayout() {
  return (
    <div className="auth-shell">
      <header className="auth-top"><a href="/sign-in" className="auth-brand">Boilà</a></header>
      <main><Slot /></main>
    </div>
  );
}
