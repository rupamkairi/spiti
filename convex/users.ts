import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/**
 * Creates the app's user record for a new `usernamePassword` identity.
 *
 * Convex Auth calls this once per account, right before the account's first
 * sign-in. The first account becomes the house owner and seeds Hall; everyone
 * after joins as a member.
 */
export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const existingUser = await ctx.db.query("users").first();
    const role = existingUser === null ? "owner" : "member";
    const userId = await ctx.db.insert("users", { role });

    if (role === "owner") {
      const now = new Date().toISOString();
      await ctx.db.insert("folders", {
        name: "Hall",
        ownerId: userId,
        parentId: null,
        kind: "room",
        visibility: "public",
        accessGrants: [],
        slug: "hall",
        createdAt: now,
        updatedAt: now,
      });
    }

    return userId;
  },
});
