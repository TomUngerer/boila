import { useEffect } from "react";
import { useSignInWithEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { api } from "@/lib/convex";
import { useAuth } from "@/providers/AuthProvider";
import { Redirect, router } from "../../router";
import { Message } from "../../ui/auth";
import { useCode } from "../../ui/useCode";
import { t } from "../../ui/i18n";

export default function MagicLink() {
  const code = useCode();
  if (!code) return <Message title={t("This link is incomplete")}>{t("Open the whole link from the email we sent you.")}</Message>;
  return <SignIn code={code} />;
}

function SignIn({ code }: { code: string }) {
  const state = useSignInWithEmailMagicLink((api as any).auth, { emailCode: code });
  const { session } = useAuth() as any;
  useEffect(() => { if (state.status === "complete") router.replace("/"); }, [state.status]);
  if (state.status === "error" && session) return <Redirect href="/" />;
  if (state.status !== "error") return <Message title={t("Signing you in…")} action={null} />;
  switch (state.userError.error) {
    case "MISSING_SECRET": return <Message title={t("Open this link in the browser you asked from")}>{t("Ask for a new link here, or sign in with your password.")}</Message>;
    case "INVALID_CHALLENGE": return <Message title={t("This link has expired")}>{t("Sign-in links last 10 minutes and work once. Ask for a new one.")}</Message>;
    default: return <Message title={t("This link didn't work")}>{t("Open the newest email we sent you.")}</Message>;
  }
}
