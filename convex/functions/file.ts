import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import {
  canEdit,
  defaultChildVisibility,
  getFileAccess,
  getFolderAccess,
  prepareAccessGrants,
} from "../lib/access";
import {
  accessGrantsValidator,
  containerThemeValidator,
  customThemeValidator,
  fileKindValidator,
  visibilityValidator,
} from "../lib/validators";
import {
  deleteThemeBackground,
  normalizeCustomTheme,
  resolveFileTheme,
  themePayload,
} from "../lib/theme";

async function resolveObjects(
  ctx: QueryCtx,
  content: Doc<"content"> | null,
): Promise<Array<Doc<"objects"> & { url: string | null | undefined }>> {
  const objectIds = content?.objectIds ?? [];
  const resolved = await Promise.all(
    objectIds.map(async (objectId) => {
      const object = await ctx.db.get("objects", objectId);
      if (!object) return null;

      return {
        ...object,
        url: object.storageId
          ? await ctx.storage.getUrl(object.storageId)
          : object.url,
      };
    }),
  );

  return resolved.filter(
    (object): object is Doc<"objects"> & { url: string | null | undefined } =>
      object !== null,
  );
}

export const listFiles = query({
  args: {
    folderId: v.id("folders"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const folder = await ctx.db.get("folders", args.folderId);
    if (!folder) {
      throw new Error("Folder not found");
    }
    const folderAccess = await getFolderAccess(ctx, userId, folder);
    if (folderAccess === "none") {
      throw new Error("Folder not found");
    }

    const candidates = await ctx.db
      .query("files")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.folderId))
      .collect();

    const visible = [];
    for (const file of candidates) {
      if ((await getFileAccess(ctx, userId, file)) !== "none") {
        visible.push(file);
      }
    }
    return visible;
  },
});

export const getFile = query({
  args: {
    fileId: v.id("files"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }

    const access = await getFileAccess(ctx, userId, file);
    if (access === "none") {
      throw new Error("File not found");
    }

    const content = await ctx.db.get("content", file.contentId);
    const objects = await resolveObjects(ctx, content);
    const backgroundStorageId = file.themeCustom?.backgroundStorageId;
    const themeBackgroundUrl = backgroundStorageId
      ? await ctx.storage.getUrl(backgroundStorageId)
      : null;
    const resolvedTheme = await resolveFileTheme(ctx, file);

    return {
      file,
      content,
      objects,
      access,
      themeBackgroundUrl,
      ...themePayload(file, resolvedTheme),
    };
  },
});

export const getFileObjects = query({
  args: {
    fileId: v.id("files"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }

    const access = await getFileAccess(ctx, userId, file);
    if (access === "none") {
      throw new Error("File not found");
    }

    const content = await ctx.db.get("content", file.contentId);
    return await resolveObjects(ctx, content);
  },
});

export const createFile = mutation({
  args: {
    name: v.string(),
    parentId: v.id("folders"),
    visibility: v.optional(visibilityValidator),
    kind: v.optional(fileKindValidator),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Name is required");
    }

    const parent = await ctx.db.get("folders", args.parentId);
    if (!parent) {
      throw new Error("Folder not found");
    }
    const parentAccess = await getFolderAccess(ctx, userId, parent);
    if (parentAccess === "none") {
      throw new Error("Folder not found");
    }
    if (!canEdit(parentAccess)) {
      throw new Error("You do not have permission to add content here");
    }

    const now = new Date().toISOString();
    const contentId = await ctx.db.insert("content", {
      text: "",
      content: "",
      photos: [],
      videos: [],
      objectIds: [],
      createdAt: now,
      updatedAt: now,
    });

    return await ctx.db.insert("files", {
      name,
      ownerId: userId,
      parentId: args.parentId,
      contentId,
      visibility: args.visibility ?? defaultChildVisibility(parent),
      accessGrants: [],
      kind: args.kind ?? "file",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const renameFile = mutation({
  args: {
    fileId: v.id("files"),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Name is required");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }
    const access = await getFileAccess(ctx, userId, file);
    if (!canEdit(access)) {
      throw new Error("You do not have permission to rename this file");
    }

    await ctx.db.patch("files", args.fileId, {
      name,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const editFile = mutation({
  args: {
    fileId: v.id("files"),
    name: v.string(),
    content: v.object({
      text: v.string(),
      content: v.string(),
      photos: v.array(v.string()),
      videos: v.array(v.string()),
      objectIds: v.array(v.id("objects")),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Name is required");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }

    const access = await getFileAccess(ctx, userId, file);
    if (!canEdit(access)) {
      throw new Error("You do not have edit access to this file");
    }

    const content = await ctx.db.get("content", file.contentId);
    if (!content) {
      throw new Error("Content not found");
    }

    const objectIds = [...new Set(args.content.objectIds)];
    const existingIds = new Set(content.objectIds ?? []);
    for (const objectId of objectIds) {
      if (existingIds.has(objectId)) {
        continue;
      }
      const object = await ctx.db.get("objects", objectId);
      if (!object || object.ownerId !== userId) {
        throw new Error("Object not found or unauthorized");
      }
    }

    const now = new Date().toISOString();
    await ctx.db.patch("files", args.fileId, {
      name,
      updatedAt: now,
    });
    await ctx.db.patch("content", content._id, {
      text: args.content.text,
      content: args.content.content,
      photos: args.content.photos,
      videos: args.content.videos,
      objectIds,
      updatedAt: now,
    });

    return {
      file: await ctx.db.get("files", args.fileId),
      content: await ctx.db.get("content", content._id),
    };
  },
});

export const attachObjectToFile = mutation({
  args: {
    fileId: v.id("files"),
    objectId: v.id("objects"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }
    const access = await getFileAccess(ctx, userId, file);
    if (!canEdit(access)) {
      throw new Error("You do not have edit access to this file");
    }

    const object = await ctx.db.get("objects", args.objectId);
    if (!object || object.ownerId !== userId) {
      throw new Error("Object not found or unauthorized");
    }

    const content = await ctx.db.get("content", file.contentId);
    if (!content) {
      throw new Error("Content not found");
    }

    const objectIds = content.objectIds ?? [];
    if (objectIds.includes(args.objectId)) {
      throw new Error("Object already attached to this file");
    }

    await ctx.db.patch("content", content._id, {
      objectIds: [...objectIds, args.objectId],
      updatedAt: new Date().toISOString(),
    });
  },
});

export const detachObjectFromFile = mutation({
  args: {
    fileId: v.id("files"),
    objectId: v.id("objects"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }
    const access = await getFileAccess(ctx, userId, file);
    if (!canEdit(access)) {
      throw new Error("You do not have edit access to this file");
    }

    const content = await ctx.db.get("content", file.contentId);
    if (!content) {
      throw new Error("Content not found");
    }

    const objectIds = content.objectIds ?? [];
    if (!objectIds.includes(args.objectId)) {
      throw new Error("Object not attached to this file");
    }

    await ctx.db.patch("content", content._id, {
      objectIds: objectIds.filter((id) => id !== args.objectId),
      updatedAt: new Date().toISOString(),
    });
  },
});

export const setFileAccess = mutation({
  args: {
    fileId: v.id("files"),
    visibility: visibilityValidator,
    accessGrants: accessGrantsValidator,
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }

    const access = await getFileAccess(ctx, userId, file);
    if (access !== "owner") {
      throw new Error("Only the file owner can manage access");
    }

    const accessGrants = await prepareAccessGrants(
      ctx,
      file.ownerId,
      args.accessGrants,
    );
    await ctx.db.patch("files", args.fileId, {
      visibility: args.visibility,
      accessGrants,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const generateThemeUploadUrl = mutation({
  args: {
    fileId: v.id("files"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }
    const access = await getFileAccess(ctx, userId, file);
    if (!canEdit(access)) {
      throw new Error("You do not have permission to change this theme");
    }

    return await ctx.storage.generateUploadUrl();
  },
});

export const setFileTheme = mutation({
  args: {
    fileId: v.id("files"),
    theme: v.optional(containerThemeValidator),
    customTheme: v.optional(customThemeValidator),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }
    const access = await getFileAccess(ctx, userId, file);
    if (!canEdit(access)) {
      throw new Error("You do not have permission to change this theme");
    }

    let nextCustom: Doc<"files">["themeCustom"];
    if (args.theme === "custom") {
      if (!args.customTheme) {
        throw new Error("Custom theme colors are required");
      }
      nextCustom = await normalizeCustomTheme(ctx, args.customTheme);
    } else if (args.customTheme) {
      throw new Error("Custom theme details require the custom theme");
    }

    const previousBackgroundId = file.themeCustom?.backgroundStorageId;
    const nextBackgroundId = nextCustom?.backgroundStorageId;

    // Theming is presentation, not an edit, so `updatedAt` stays untouched.
    await ctx.db.patch("files", args.fileId, {
      theme: args.theme,
      themeCustom: nextCustom,
    });

    if (previousBackgroundId && previousBackgroundId !== nextBackgroundId) {
      await deleteThemeBackground(ctx, previousBackgroundId);
    }
  },
});

export const deleteFile = mutation({
  args: {
    fileId: v.id("files"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await ctx.db.get("files", args.fileId);
    if (!file) {
      throw new Error("File not found");
    }

    const access = await getFileAccess(ctx, userId, file);
    if (access !== "owner") {
      throw new Error("Only the file owner can delete this file");
    }

    const backgroundId = file.themeCustom?.backgroundStorageId;
    const boardItems = await ctx.db
      .query("boardItems")
      .withIndex("by_fileId", (q) => q.eq("fileId", args.fileId))
      .collect();
    for (const item of boardItems) {
      await ctx.db.delete("boardItems", item._id);
    }
    await ctx.db.delete("content", file.contentId);
    await ctx.db.delete("files", args.fileId);
    await deleteThemeBackground(ctx, backgroundId);
  },
});
