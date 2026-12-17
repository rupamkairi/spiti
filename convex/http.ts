import { httpRouter } from "convex/server";

// Convex Auth v2 mounts its routes on the components themselves, so the app
// only needs the (empty) router.
const http = httpRouter();

export default http;
