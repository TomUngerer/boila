/**
 * The whole app: Convex (with auth) around the route tree in src/web/app.
 */
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ExpoRouterRoot as RouterRoot } from "../web/router";
import NotFound from "../web/app/+not-found";
import { api } from "../../convex/_generated/api";
import { convex } from "../lib/convex";

export default function App() {
  return (
    <ConvexAuthProvider
      client={convex}
      api={{ refreshSession: api.auth.refreshSession, signOut: api.auth.signOut, isAuthenticated: api.auth.isAuthenticated }}
    >
      <RouterRoot notFound={<NotFound />} />
    </ConvexAuthProvider>
  );
}
