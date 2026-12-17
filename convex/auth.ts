import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import { components, internal } from "./_generated/api";

// The core owns sessions: sign-out, refresh and the liveness check the client
// subscribes to.
const auth = setupConvexAuth({ component: components.auth });

export const { signOut, refreshSession, isAuthenticated } = auth;

// The app's only sign-in method. The account's identifier (the email typed on
// the sign-in form) is stored by the username component, the password hash by
// the password component; `internal.users.createUser` owns the app's user row.
export const { signInWithUsernamePassword, signUpWithUsernamePassword } =
  setupUsernamePassword(auth, {
    component: components.authPassword,
    usernameComponent: components.authUsername,
  }).attachUserCallbacks({ createUser: internal.users.createUser });
