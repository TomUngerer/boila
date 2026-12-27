import { Wordmark } from "../../ui/Logo";
import { useAuth } from "@/providers/AuthProvider";
import { Redirect, Slot } from "../../router";
import { LanguageSwitch } from "../../ui/auth";

export default function AuthLayout() {
  const { session } = useAuth() as any;
  if (session) return <Redirect href="/" />;
  return (
    <div className="auth-shell">
      <header className="auth-top"><a href="/sign-in" className="auth-brand"><Wordmark height={26} /></a><LanguageSwitch /></header>
      <main><Slot /></main>
    </div>
  );
}
