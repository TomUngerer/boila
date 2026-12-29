import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupEmailPassword } from "@convex-dev/auth/methods/email-password/server";
import { setupEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { makeFunctionReference } from "convex/server";
import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";

// Env vars are declared in convex.config.ts. SITE_URL defaults to the Astro
// dev server.
const SITE_URL = env.SITE_URL ?? "http://localhost:4340";

const emailSender = {
  kind: "resend" as const,
  // Through devEmail.send, which forwards to Resend unless DEV_EMAIL_INBOX=1.
  sendEmail: makeFunctionReference<"mutation">("devEmail:send") as unknown as typeof components.resend.lib.sendEmail,
  apiKey: env.RESEND_API_KEY,
  from: `${env.SENDER_NAME ?? "Boilà"} <${env.SENDER_EMAIL}>`,
};

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

/** Email + password. The email must be validated by link before first sign-in. */
export const {
  signUpWithEmailPassword,
  completeSignUpWithEmailPassword,
  signInWithEmailPassword,
  changePassword,
  startPasswordRecovery,
  checkPasswordRecovery,
  completePasswordRecovery,
  startChangeEmail,
  completeChangeEmail,
} = setupEmailPassword(auth, {
  component: components.authEmail,
  passwordComponent: components.authPassword,
  emailSender,
  urls: {
    signUp: `${SITE_URL}/auth/verify-email`,
    changeEmail: `${SITE_URL}/auth/confirm-email-change`,
    recovery: `${SITE_URL}/auth/reset-password`,
  },
}).attachUserCallbacks({
  createUser: internal.users.createUser,
});

/**
 * Passwordless sign-in. Uses the same email component, so an address that
 * already has a password account signs into that same user.
 */
export const { sendEmailMagicLink, signInWithEmailMagicLink } =
  setupEmailMagicLink(auth, {
    component: components.authEmail,
    emailSender,
    url: `${SITE_URL}/auth/magic-link`,
  }).attachUserCallbacks({
    createUser: internal.users.createUser,
  });

/** "Continue with Google". Someone who already has an account with that address gets into it (users.ts). */
export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(auth, {
  component: components.authGoogle,
  allowedRedirectOrigins: [SITE_URL],
}).attachUserCallbacks({
  createUser: internal.users.createGoogleUser,
});
