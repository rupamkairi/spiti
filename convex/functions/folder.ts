import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import {
  defaultChildVisibility,
  getFolderAccess,
  prepareAccessGrants,
} from "../lib/access";
import {
  accessGrantsValidator,
  visibilityValidator,
} from "../lib/validators";

export const listRooms = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const rooms = await ctx.db
      .query("folders")
      .withIndex("by_parentId", (q) => q.eq("parentId", null))
      .filter((q) => q.eq(q.field("kind"), "room"))
      .collect();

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

    return { folder, access };
  },
});

export const createRoom = mutation({
  args: {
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

    const now = new Date().toISOString();
    return await ctx.db.insert("folders", {
      name,
      ownerId: userId,
      parentId: null,
      kind: "room",
      visibility: "public",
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

    const now = new Date().toISOString();
    return await ctx.db.insert("folders", {
      name,
      ownerId: userId,
      parentId: args.parentId,
      kind: "folder",
      visibility: defaultChildVisibility(parent),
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
    if (folder.kind === "room") {
      throw new Error("Rooms are always visible");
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
    if (folder.kind === "room") {
      throw new Error("Rooms cannot be deleted");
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
      throw new Error("Folder is not empty");
    }

    const childFile = await ctx.db
      .query("files")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.folderId))
      .first();
    if (childFile) {
      throw new Error("Folder is not empty");
    }

    await ctx.db.delete("folders", args.folderId);
  },
});
