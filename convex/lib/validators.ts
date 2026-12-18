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

// Files are the shared "items" of the house: rich-text documents, boards and
// albums all live in the `files` table. Existing rows without `kind` are files.
export const fileKindValidator = v.union(
  v.literal("file"),
  v.literal("board"),
  v.literal("album"),
);

export const linkMetadataValidator = v.object({
  title: v.optional(v.string()),
  description: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
  siteName: v.optional(v.string()),
});

// Keep in sync with `CONTAINER_THEMES` in `src/lib/containerTheme.ts`.
// Undefined means "follow the parent"; `"house"` stops inheritance.
export const containerThemeValidator = v.union(
  v.literal("house"),
  v.literal("clay"),
  v.literal("cobalt"),
  v.literal("plum"),
  v.literal("teal"),
  v.literal("amber"),
  v.literal("rose"),
  v.literal("custom"),
);

// Custom container palette: two user colors (hex) plus an optional uploaded
// background stored in Convex Storage.
export const customThemeValidator = v.object({
  base: v.string(),
  accent: v.string(),
  backgroundStorageId: v.optional(v.id("_storage")),
});
