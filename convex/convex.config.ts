import { defineApp } from "convex/server";
import auth from "@convex-dev/auth/convex.config";
import authUsername from "@convex-dev/auth/components/username/convex.config";
import authPassword from "@convex-dev/auth/components/password/convex.config";

const app = defineApp();
app.use(auth);
app.use(authUsername);
app.use(authPassword);

export default app;
