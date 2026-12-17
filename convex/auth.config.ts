import type { AuthConfig } from "convex/server";
import { convexAuthProvider } from "@convex-dev/auth/server";

// Convex Auth v2 signs access tokens with the deployment's own key, so no
// JWT_PRIVATE_KEY / JWKS environment variables are needed.
export default {
  providers: [convexAuthProvider()],
} satisfies AuthConfig;
