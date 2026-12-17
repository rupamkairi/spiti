import { getAuthUserId } from "@convex-dev/auth/server";
import { components } from "../_generated/api";
import { query } from "../_generated/server";

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const user = await ctx.db.get("users", userId);
    if (user === null) return null;

    // The identifier the user signed in with lives in the username component.
    const username = await ctx.runQuery(
      components.authUsername.public.getUsername,
      { userId },
    );

    return { ...user, username };
  },
});

export const listMembers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthenticated");
    }

    const users = await ctx.db.query("users").collect();
    return await Promise.all(
      users.map(async (user) => {
        const username = await ctx.runQuery(
          components.authUsername.public.getUsername,
          { userId: user._id },
        );
        return {
          _id: user._id,
          name: user.name ?? null,
          username,
          role: user.role,
        };
      }),
    );
  },
});
