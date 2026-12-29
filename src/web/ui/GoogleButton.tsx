import { useState } from "react";
import { useOauth, useSignInWithGoogle, type OauthFlowError } from "@convex-dev/auth/methods/google/react";
import { ConvexError } from "convex/values";
import { api } from "@/lib/convex";
import Button from "./Button";
import { t } from "./i18n";

/** What to say when it didn't work once back from Google. */
function why(e: OauthFlowError) {
  if (e.error === "ACCESS_DENIED") return t("You cancelled signing in with Google.");
  if (e.error === "EXPIRED") return t("That took too long. Try again.");
  if (e.error === "OTHER_ERROR" && e.cause instanceof ConvexError && e.cause.data?.code === "USE_EMAIL") return t("You already have an account with that address. Sign in with your email instead.");
  return t("Couldn't sign in with Google. Try again.");
}

/** "Continue with Google", for signing in and signing up alike, under a line saying "or". */
export default function GoogleButton() {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const go = async () => {
    setFailed(false);
    setBusy(true);
    // Back to the sign-in screen: it moves on by itself once signed in, and shows what went wrong if not.
    const r = await signIn({ redirectTo: `${location.origin}/sign-in` });
    if (r.status === "redirect") return;
    setBusy(false);
    setFailed(true);
  };
  const error = failed ? t("Couldn't reach Google. Try again.") : flowError && !busy ? why(flowError) : null;
  return (
    <div className="stack google">
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <Button variant="light" block loading={busy} onClick={go}>
        <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {t("Continue with Google")}
      </Button>
      <p className="or"><span>{t("or")}</span></p>
    </div>
  );
}
