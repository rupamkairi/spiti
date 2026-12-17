import { v } from "convex/values";

export const accessLevelValidator = v.union(
  v.literal("view"),
  v.literal("edit"),
);

export const accessGrantValidator = v.object({
  userId: v.id("users"),
  level: accessLevelValidator,
});

export const accessGrantsValidator = v.array(accessGrantValidator);

export const visibilityValidator = v.union(
  v.literal("public"),
  v.literal("private"),
);

export const folderKindValidator = v.union(
  v.literal("room"),
  v.literal("folder"),
);
