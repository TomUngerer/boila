import { defineApp } from "convex/server";
import { v } from "convex/values";
import auth from "@convex-dev/auth/convex.config.js";
import authEmail from "@convex-dev/auth/components/email/convex.config.js";
import authGoogle from "@convex-dev/auth/components/google/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import resend from "@convex-dev/resend/convex.config.js";

// Deployment environment variables, validated at deploy time. Set them with
// `npx convex env set NAME value`.
const app = defineApp({
  env: {
    // From resend.com → API Keys.
    RESEND_API_KEY: v.string(),
    // An address on a domain verified with Resend. Until a domain is
    // verified, onboarding@resend.dev only delivers to your own Resend
    // account's address.
    SENDER_EMAIL: v.string(),
    // Defaults in auth.ts.
    SENDER_NAME: v.optional(v.string()),
    // Google sign-in: an OAuth client from console.cloud.google.com, whose redirect address is
    // <this deployment>.convex.site/oauth/google/callback.
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    // Origin of the Astro site; the emailed links open it.
    SITE_URL: v.optional(v.string()),
    // Notifications on phones: a key pair from `npx web-push generate-vapid-keys`, one per deployment. Changing it
    // unregisters every phone. Without it, notifications only show in the app.
    VAPID_PUBLIC_KEY: v.optional(v.string()),
    VAPID_PRIVATE_KEY: v.optional(v.string()),
    // "1" on a local dev backend only: auth emails go to the devEmails
    // table instead of Resend (read them with `npx convex run devEmail:latest`).
    DEV_EMAIL_INBOX: v.optional(v.string()),
  },
});

// Convex Auth core: sessions and refresh tokens. Must be mounted as `auth`.
app.use(auth);
// Verified email addresses and the emailed-link challenges, shared by the
// password and magic-link methods, so both resolve an address to one user.
app.use(authEmail);
// Password hashes.
app.use(authPassword);
// Google accounts. The prefix makes the redirect address above.
app.use(authGoogle, { httpPrefix: "/oauth/google", env: { CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID, CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET } });
// Sends the auth emails.
app.use(resend);

export default app;
