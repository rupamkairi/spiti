import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  accessGrantsValidator,
  containerThemeValidator,
  customThemeValidator,
  fileKindValidator,
  folderKindValidator,
  linkMetadataValidator,
  visibilityValidator,
} from "./lib/validators";

// Convex Auth v2 keeps its own state in components; the app owns this table
// and `convex/users.ts` creates the rows.
export default defineSchema({
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    nickname: v.optional(v.union(v.string(), v.null())),
    birthday: v.optional(v.union(v.string(), v.null())),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    role: v.union(v.literal("owner"), v.literal("member")),
  })
    .index("email", ["email"])
    .index("phone", ["phone"]),
  folders: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    parentId: v.union(v.id("folders"), v.null()),
    kind: folderKindValidator,
    visibility: visibilityValidator,
    accessGrants: accessGrantsValidator,
    theme: v.optional(containerThemeValidator),
    themeCustom: v.optional(customThemeValidator),
    slug: v.optional(v.string()),
    createdAt: v.string(),
    updatedAt: v.union(v.string(), v.null()),
  })
    .index("by_parentId", ["parentId"])
    .index("by_ownerId", ["ownerId"])
    .index("by_slug", ["slug"]),
  files: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    parentId: v.id("folders"),
    contentId: v.id("content"),
    visibility: visibilityValidator,
    accessGrants: accessGrantsValidator,
    kind: v.optional(fileKindValidator),
    theme: v.optional(containerThemeValidator),
    themeCustom: v.optional(customThemeValidator),
    createdAt: v.string(),
    updatedAt: v.union(v.string(), v.null()),
  })
    .index("by_parentId", ["parentId"])
    .index("by_ownerId", ["ownerId"])
    .index("by_contentId", ["contentId"]),
  content: defineTable({
    text: v.string(),
    content: v.string(),
    photos: v.array(v.string()),
    videos: v.array(v.string()),
    objectIds: v.optional(v.array(v.id("objects"))),
    createdAt: v.string(),
    updatedAt: v.union(v.string(), v.null()),
  }),
  objects: defineTable({
    storageId: v.optional(v.id("_storage")),
    url: v.optional(v.string()),
    type: v.string(),
    name: v.string(),
    metadata: v.optional(linkMetadataValidator),
    ownerId: v.id("users"),
    createdAt: v.string(),
  }).index("by_ownerId", ["ownerId"]),
  boardItems: defineTable({
    fileId: v.id("files"),
    kind: v.union(v.literal("object"), v.literal("text")),
    objectId: v.optional(v.id("objects")),
    text: v.optional(v.string()),
    x: v.number(),
    y: v.number(),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_fileId", ["fileId"])
    .index("by_objectId", ["objectId"]),
});
