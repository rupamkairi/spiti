import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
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
  folderKindValidator,
  visibilityValidator,
} from "../lib/validators";

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const MAX_THEME_BACKGROUND_BYTES = 5 * 1024 * 1024;
const ALLOWED_BACKGROUND_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const getHallRoom = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const hall = await ctx.db
      .query("folders")
      .withIndex("by_slug", (q) => q.eq("slug", "hall"))
      .first();
    if (!hall) {
      return null;
    }
    const access = await getFolderAccess(ctx, userId, hall);
    return access === "none" ? null : hall;
  },
});

export const listRooms = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const topLevel = await ctx.db
      .query("folders")
      .withIndex("by_parentId", (q) => q.eq("parentId", null))
      .collect();

    const rooms = [];
    for (const folder of topLevel) {
      if (folder.kind !== "room") continue;
      if ((await getFolderAccess(ctx, userId, folder)) !== "none") {
        rooms.push(folder);
      }
    }

    return rooms.sort((a, b) => {
      const aRank = a.slug === "hall" ? 0 : 1;
      const bRank = b.slug === "hall" ? 0 : 1;
      if (aRank !== bRank) return aRank - bRank;
      return a.createdAt.localeCompare(b.createdAt);
    });
  },
});

export const listFolders = query({
  args: {
    parentId: v.id("folders"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const parent = await ctx.db.get("folders", args.parentId);
    if (!parent) {
      throw new Error("Folder not found");
    }
    const parentAccess = await getFolderAccess(ctx, userId, parent);
    if (parentAccess === "none") {
      throw new Error("Folder not found");
    }

    const candidates = await ctx.db
      .query("folders")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.parentId))
      .collect();

    const visible = [];
    for (const folder of candidates) {
      if (folder.kind !== "folder") {
        continue;
      }
      if ((await getFolderAccess(ctx, userId, folder)) !== "none") {
        visible.push(folder);
      }
    }
    return visible;
  },
});

export const listChildren = query({
  args: {
    parentId: v.id("folders"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const parent = await ctx.db.get("folders", args.parentId);
    if (!parent) {
      throw new Error("Folder not found");
    }
    const parentAccess = await getFolderAccess(ctx, userId, parent);
    if (parentAccess === "none") {
      throw new Error("Folder not found");
    }

    const childFolders = await ctx.db
      .query("folders")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.parentId))
      .collect();

    const rooms: Array<Doc<"folders">> = [];
    const folders: Array<Doc<"folders">> = [];
    for (const child of childFolders) {
      if ((await getFolderAccess(ctx, userId, child)) === "none") continue;
      if (child.kind === "room") {
        rooms.push(child);
      } else {
        folders.push(child);
      }
    }

    const fileCandidates = await ctx.db
      .query("files")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.parentId))
      .collect();

    const files: Array<Doc<"files">> = [];
    for (const file of fileCandidates) {
      if ((await getFileAccess(ctx, userId, file)) !== "none") {
        files.push(file);
      }
    }

    return { rooms, folders, files };
  },
});

export const getFolder = query({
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

    const access = await getFolderAccess(ctx, userId, folder);
    if (access === "none") {
      throw new Error("Folder not found");
    }

    const backgroundStorageId = folder.themeCustom?.backgroundStorageId;
    const themeBackgroundUrl = backgroundStorageId
      ? await ctx.storage.getUrl(backgroundStorageId)
      : null;

    return { folder, access, themeBackgroundUrl };
  },
});

export const getFolderPath = query({
  args: {
    folderId: v.id("folders"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const trail: Array<{
      _id: Id<"folders">;
      name: string;
      kind: "room" | "folder";
    }> = [];
    const seen = new Set<string>();
    let currentId: Id<"folders"> | null = args.folderId;

    while (currentId && !seen.has(currentId)) {
      seen.add(currentId);
      const folder: Doc<"folders"> | null = await ctx.db.get("folders", currentId);
      if (!folder) break;
      if ((await getFolderAccess(ctx, userId, folder)) === "none") break;
      trail.unshift({ _id: folder._id, name: folder.name, kind: folder.kind });
      currentId = folder.parentId;
    }

    return trail;
  },
});

export const createRoom = mutation({
  args: {
    name: v.string(),
    visibility: v.optional(visibilityValidator),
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

    const now = new Date().toISOString();
    return await ctx.db.insert("folders", {
      name,
      ownerId: userId,
      parentId: null,
      kind: "room",
      visibility: args.visibility ?? "public",
      accessGrants: [],
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const createFolder = mutation({
  args: {
    name: v.string(),
    parentId: v.id("folders"),
    visibility: v.optional(visibilityValidator),
    kind: v.optional(folderKindValidator),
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
    const access = await getFolderAccess(ctx, userId, parent);
    if (access === "none") {
      throw new Error("Folder not found");
    }
    if (!canEdit(access)) {
      throw new Error("You do not have permission to add content here");
    }

    const now = new Date().toISOString();
    return await ctx.db.insert("folders", {
      name,
      ownerId: userId,
      parentId: args.parentId,
      kind: args.kind ?? "folder",
      visibility: args.visibility ?? defaultChildVisibility(parent),
      accessGrants: [],
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const setFolderAccess = mutation({
  args: {
    folderId: v.id("folders"),
    visibility: visibilityValidator,
    accessGrants: accessGrantsValidator,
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
    const access = await getFolderAccess(ctx, userId, folder);
    if (access !== "owner") {
      throw new Error("Only the folder owner can manage access");
    }

    const accessGrants = await prepareAccessGrants(
      ctx,
      folder.ownerId,
      args.accessGrants,
    );
    await ctx.db.patch("folders", args.folderId, {
      visibility: args.visibility,
      accessGrants,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const renameFolder = mutation({
  args: {
    folderId: v.id("folders"),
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

    const folder = await ctx.db.get("folders", args.folderId);
    if (!folder) {
      throw new Error("Folder not found");
    }
    const access = await getFolderAccess(ctx, userId, folder);
    if (!canEdit(access)) {
      throw new Error("You do not have permission to rename this folder");
    }

    await ctx.db.patch("folders", args.folderId, {
      name,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const generateThemeUploadUrl = mutation({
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
    const access = await getFolderAccess(ctx, userId, folder);
    if (!canEdit(access)) {
      throw new Error("You do not have permission to change this theme");
    }

    return await ctx.storage.generateUploadUrl();
  },
});

export const setFolderTheme = mutation({
  args: {
    folderId: v.id("folders"),
    theme: v.optional(containerThemeValidator),
    customTheme: v.optional(customThemeValidator),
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
    const access = await getFolderAccess(ctx, userId, folder);
    if (!canEdit(access)) {
      throw new Error("You do not have permission to change this theme");
    }

    let nextCustom: Doc<"folders">["themeCustom"];
    if (args.theme === "custom") {
      if (!args.customTheme) {
        throw new Error("Custom theme colors are required");
      }
      const base = args.customTheme.base.trim().toLowerCase();
      const accent = args.customTheme.accent.trim().toLowerCase();
      if (!HEX_COLOR.test(base) || !HEX_COLOR.test(accent)) {
        throw new Error("Colors must be 6-digit hex values");
      }

      const backgroundStorageId =
        args.customTheme.backgroundStorageId;
      if (backgroundStorageId) {
        const metadata = await ctx.db.system.get(
          "_storage",
          backgroundStorageId,
        );
        if (!metadata) {
          throw new Error("Background image was not found");
        }
        if (
          !metadata.contentType ||
          !ALLOWED_BACKGROUND_TYPES.has(metadata.contentType)
        ) {
          throw new Error(
            "Background must be a JPEG, PNG, WebP or AVIF image",
          );
        }
        if (metadata.size > MAX_THEME_BACKGROUND_BYTES) {
          throw new Error("Background image must be 5 MB or smaller");
        }
      }

      nextCustom = {
        base,
        accent,
        ...(backgroundStorageId ? { backgroundStorageId } : {}),
      };
    } else if (args.customTheme) {
      throw new Error("Custom theme details require the custom theme");
    }

    const previousBackgroundId = folder.themeCustom?.backgroundStorageId;
    const nextBackgroundId = nextCustom?.backgroundStorageId;

    await ctx.db.patch("folders", args.folderId, {
      theme: args.theme,
      themeCustom: nextCustom,
      updatedAt: new Date().toISOString(),
    });

    if (previousBackgroundId && previousBackgroundId !== nextBackgroundId) {
      try {
        await ctx.storage.delete(previousBackgroundId);
      } catch {
        // The previous blob may already be gone; the folder is saved anyway.
      }
    }
  },
});

export const deleteFolder = mutation({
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
    if (folder.kind === "room" && folder.parentId === null) {
      throw new Error("Top-level rooms cannot be deleted");
    }

    const access = await getFolderAccess(ctx, userId, folder);
    if (access !== "owner") {
      throw new Error("Only the folder owner can delete this folder");
    }

    const childFolder = await ctx.db
      .query("folders")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.folderId))
      .first();
    if (childFolder) {
      throw new Error("Only empty rooms and folders can be deleted");
    }

    const childFile = await ctx.db
      .query("files")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.folderId))
      .first();
    if (childFile) {
      throw new Error("Only empty rooms and folders can be deleted");
    }

    const backgroundId = folder.themeCustom?.backgroundStorageId;
    await ctx.db.delete("folders", args.folderId);
    if (backgroundId) {
      try {
        await ctx.storage.delete(backgroundId);
      } catch {
        // Cleanup is best-effort; the folder itself is already removed.
      }
    }
  },
});
