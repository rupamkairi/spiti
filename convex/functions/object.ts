import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getFileAccess } from "../lib/access";
import { linkMetadataValidator } from "../lib/validators";

async function canAccessObject(
  ctx: QueryCtx,
  userId: Id<"users">,
  object: Doc<"objects">,
): Promise<boolean> {
  if (object.ownerId === userId) {
    return true;
  }

  const contents = await ctx.db.query("content").collect();
  for (const content of contents) {
    if (!(content.objectIds ?? []).includes(object._id)) {
      continue;
    }
    const file = await ctx.db
      .query("files")
      .withIndex("by_contentId", (q) => q.eq("contentId", content._id))
      .first();
    if (!file) {
      continue;
    }
    if ((await getFileAccess(ctx, userId, file)) !== "none") {
      return true;
    }
  }

  const boardItems = await ctx.db
    .query("boardItems")
    .withIndex("by_objectId", (q) => q.eq("objectId", object._id))
    .collect();
  for (const item of boardItems) {
    const file = await ctx.db.get("files", item.fileId);
    if (file && (await getFileAccess(ctx, userId, file)) !== "none") {
      return true;
    }
  }
  return false;
}

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveObject = mutation({
  args: {
    storageId: v.optional(v.id("_storage")),
    url: v.optional(v.string()),
    name: v.string(),
    type: v.string(),
    metadata: v.optional(linkMetadataValidator),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    if ((args.storageId === undefined) === (args.url === undefined)) {
      throw new Error("Provide exactly one of storageId or url");
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Name is required");
    }

    return await ctx.db.insert("objects", {
      storageId: args.storageId,
      url: args.url,
      name,
      type: args.type,
      metadata: args.metadata,
      ownerId: userId,
      createdAt: new Date().toISOString(),
    });
  },
});

export const listObjects = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const objects = await ctx.db
      .query("objects")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", userId))
      .order("desc")
      .collect();

    return await Promise.all(
      objects.map(async (object) => ({
        ...object,
        url: object.storageId
          ? await ctx.storage.getUrl(object.storageId)
          : object.url,
      })),
    );
  },
});

export const getObject = query({
  args: {
    objectId: v.id("objects"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const object = await ctx.db.get("objects", args.objectId);
    if (!object || !(await canAccessObject(ctx, userId, object))) {
      throw new Error("Object not found or unauthorized");
    }

    return {
      ...object,
      url: object.storageId
        ? await ctx.storage.getUrl(object.storageId)
        : object.url,
    };
  },
});

export const deleteObject = mutation({
  args: {
    objectId: v.id("objects"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthenticated");
    }

    const object = await ctx.db.get("objects", args.objectId);
    if (!object || object.ownerId !== userId) {
      throw new Error("Object not found or unauthorized");
    }

    if (object.storageId) {
      await ctx.storage.delete(object.storageId);
    }

    const now = new Date().toISOString();
    const contents = await ctx.db.query("content").collect();
    for (const content of contents) {
      const objectIds = content.objectIds ?? [];
      if (!objectIds.includes(args.objectId)) {
        continue;
      }
      await ctx.db.patch("content", content._id, {
        objectIds: objectIds.filter((id) => id !== args.objectId),
        updatedAt: now,
      });
    }

    const boardItems = await ctx.db
      .query("boardItems")
      .withIndex("by_objectId", (q) => q.eq("objectId", args.objectId))
      .collect();
    for (const item of boardItems) {
      await ctx.db.delete("boardItems", item._id);
    }

    await ctx.db.delete("objects", args.objectId);
  },
});
