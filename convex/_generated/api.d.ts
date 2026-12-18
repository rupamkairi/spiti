/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as functions_board from "../functions/board.js";
import type * as functions_file from "../functions/file.js";
import type * as functions_folder from "../functions/folder.js";
import type * as functions_link from "../functions/link.js";
import type * as functions_object from "../functions/object.js";
import type * as functions_user from "../functions/user.js";
import type * as http from "../http.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_theme from "../lib/theme.js";
import type * as lib_validators from "../lib/validators.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  "functions/board": typeof functions_board;
  "functions/file": typeof functions_file;
  "functions/folder": typeof functions_folder;
  "functions/link": typeof functions_link;
  "functions/object": typeof functions_object;
  "functions/user": typeof functions_user;
  http: typeof http;
  "lib/access": typeof lib_access;
  "lib/theme": typeof lib_theme;
  "lib/validators": typeof lib_validators;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
};
