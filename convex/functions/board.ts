import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { canEdit, getFileAccess } from "../lib/access";

const boardItemKindValidator = v.union(
  v.literal("object"),
  v.literal("text"),
);

async function requireBoard(
  ctx: QueryCtx,
  userId: Id<"users">,
  fileId: Id<"files">,
  needEdit: boolean,
): Promise<Doc<"files">> {
  const file = await ctx.db.get("files", fileId);
  if (!file || (file.kind ?? "file") !== "board") {
    throw new Error("Board not found");
  }
  const access = await getFileAccess(ctx, userId, file);
  if (access === "none") {
    throw new Error("Board not found");
  }
  if (needEdit && !canEdit(access)) {
    throw new Error("You do not have permission to edit this board");
  }
  return file;
}

export const listBoardItems = query({
  args: {
    fileId: v.id("files"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    await requireBoard(ctx, userId, args.fileId, false);
    return await ctx.db
      .query("boardItems")
      .withIndex("by_fileId", (q) => q.eq("fileId", args.fileId))
      .collect();
  },
});

export const addBoardItem = mutation({
  args: {
    fileId: v.id("files"),
    kind: boardItemKindValidator,
    objectId: v.optional(v.id("objects")),
    text: v.optional(v.string()),
    x: v.number(),
    y: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const file = await requireBoard(ctx, userId, args.fileId, true);

    if (!Number.isFinite(args.x) || !Number.isFinite(args.y)) {
      throw new Error("Invalid item position");
    }

    if (args.kind === "object") {
      if (!args.objectId) {
        throw new Error("An object is required for object items");
      }
      const object = await ctx.db.get("objects", args.objectId);
      if (!object || object.ownerId !== userId) {
        throw new Error("Object not found or unauthorized");
      }
    } else {
      const text = (args.text ?? "").trim();
      if (!text) {
        throw new Error("Note text is required");
      }
      if (args.objectId) {
        throw new Error("Text items cannot reference an object");
      }
    }

    const now = new Date().toISOString();
    const itemId = await ctx.db.insert("boardItems", {
      fileId: args.fileId,
      kind: args.kind,
      objectId: args.kind === "object" ? args.objectId : undefined,
      text: args.kind === "text" ? (args.text ?? "").trim() : undefined,
      x: args.x,
      y: args.y,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch("files", file._id, { updatedAt: now });
    return itemId;
  },
});

export const moveBoardItem = mutation({
  args: {
    itemId: v.id("boardItems"),
    x: v.number(),
    y: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const item = await ctx.db.get("boardItems", args.itemId);
    if (!item) {
      throw new Error("Board item not found");
    }
    await requireBoard(ctx, userId, item.fileId, true);

    if (!Number.isFinite(args.x) || !Number.isFinite(args.y)) {
      throw new Error("Invalid item position");
    }

    const now = new Date().toISOString();
    await ctx.db.patch("boardItems", args.itemId, {
      x: args.x,
      y: args.y,
      updatedAt: now,
    });
    await ctx.db.patch("files", item.fileId, { updatedAt: now });
  },
});

export const updateBoardItem = mutation({
  args: {
    itemId: v.id("boardItems"),
    text: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const item = await ctx.db.get("boardItems", args.itemId);
    if (!item) {
      throw new Error("Board item not found");
    }
    await requireBoard(ctx, userId, item.fileId, true);

    const patch: {
      text?: string;
      width?: number;
      height?: number;
      updatedAt: string;
    } = { updatedAt: new Date().toISOString() };

    if (args.text !== undefined) {
      if (item.kind !== "text") {
        throw new Error("Only text items can change their text");
      }
      const text = args.text.trim();
      if (!text) {
        throw new Error("Note text is required");
      }
      patch.text = text;
    }
    if (args.width !== undefined) {
      if (!Number.isFinite(args.width)) {
        throw new Error("Invalid item size");
      }
      patch.width = Math.min(Math.max(args.width, 160), 720);
    }
    if (args.height !== undefined) {
      if (!Number.isFinite(args.height)) {
        throw new Error("Invalid item size");
      }
      patch.height = Math.min(Math.max(args.height, 100), 900);
    }

    await ctx.db.patch("boardItems", args.itemId, patch);
    await ctx.db.patch("files", item.fileId, { updatedAt: patch.updatedAt });
  },
});

export const removeBoardItem = mutation({
  args: {
    itemId: v.id("boardItems"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const item = await ctx.db.get("boardItems", args.itemId);
    if (!item) {
      throw new Error("Board item not found");
    }
    await requireBoard(ctx, userId, item.fileId, true);

    await ctx.db.delete("boardItems", args.itemId);
    await ctx.db.patch("files", item.fileId, {
      updatedAt: new Date().toISOString(),
    });
  },
});
