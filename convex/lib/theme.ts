import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const MAX_THEME_BACKGROUND_BYTES = 5 * 1024 * 1024;
const ALLOWED_BACKGROUND_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export type ThemeCustom = Doc<"folders">["themeCustom"];

export type ResolvedTheme = {
  /** Stored theme id, or undefined when nothing anywhere sets one. */
  theme: string | undefined;
  themeCustom: ThemeCustom;
  /** Signed URL for the custom background owned by the resolving node. */
  backgroundUrl: string | null;
  /** Name of the container that supplied the theme. */
  sourceName: string | null;
};

const NO_THEME: ResolvedTheme = {
  theme: undefined,
  themeCustom: undefined,
  backgroundUrl: null,
  sourceName: null,
};

async function withBackground(
  ctx: QueryCtx,
  theme: string,
  themeCustom: ThemeCustom,
  sourceName: string,
): Promise<ResolvedTheme> {
  const backgroundStorageId = themeCustom?.backgroundStorageId;
  const backgroundUrl = backgroundStorageId
    ? await ctx.storage.getUrl(backgroundStorageId)
    : null;
  return { theme, themeCustom, backgroundUrl, sourceName };
}

/**
 * The theme a folder renders with: its own when set, otherwise the nearest
 * ancestor's. Stored `undefined` means "follow the parent", while `"house"`
 * stops inheritance and uses the plain house theme.
 */
export async function resolveFolderTheme(
  ctx: QueryCtx,
  folder: Doc<"folders">,
): Promise<ResolvedTheme> {
  const seen = new Set<string>();
  let current: Doc<"folders"> | null = folder;
  while (current && !seen.has(current._id)) {
    seen.add(current._id);
    if (current.theme !== undefined) {
      return await withBackground(
        ctx,
        current.theme,
        current.themeCustom,
        current.name,
      );
    }
    current = current.parentId
      ? await ctx.db.get("folders", current.parentId)
      : null;
  }
  return NO_THEME;
}

/** Files follow their own theme when set, otherwise their parent folder chain. */
export async function resolveFileTheme(
  ctx: QueryCtx,
  file: Doc<"files">,
): Promise<ResolvedTheme> {
  if (file.theme !== undefined) {
    return await withBackground(
      ctx,
      file.theme,
      file.themeCustom,
      file.name,
    );
  }
  const parent = await ctx.db.get("folders", file.parentId);
  if (!parent) {
    return NO_THEME;
  }
  return await resolveFolderTheme(ctx, parent);
}

export type ThemePayload = {
  /** What the shell should render while this node is open. */
  effectiveTheme: {
    theme: string | undefined;
    themeCustom: ThemeCustom;
    backgroundUrl: string | null;
  };
  /**
   * The ancestor theme this node follows while it has no theme of its own.
   * Null when the node sets its own theme or nothing is inherited.
   */
  inheritedTheme: {
    sourceName: string;
    theme: string;
    themeCustom: ThemeCustom;
    backgroundUrl: string | null;
  } | null;
};

export function themePayload(
  own: { theme?: string; themeCustom?: ThemeCustom },
  resolved: ResolvedTheme,
): ThemePayload {
  const effectiveTheme = {
    theme: resolved.theme,
    themeCustom: resolved.themeCustom,
    backgroundUrl: resolved.backgroundUrl,
  };
  const inheritedTheme =
    own.theme === undefined &&
    resolved.theme !== undefined &&
    resolved.theme !== "house" &&
    resolved.sourceName !== null
      ? {
          sourceName: resolved.sourceName,
          theme: resolved.theme,
          themeCustom: resolved.themeCustom,
          backgroundUrl: resolved.backgroundUrl,
        }
      : null;
  return { effectiveTheme, inheritedTheme };
}

/** Validate and normalize the two user colors plus an optional uploaded blob. */
export async function normalizeCustomTheme(
  ctx: MutationCtx,
  custom: {
    base: string;
    accent: string;
    backgroundStorageId?: Id<"_storage">;
  },
): Promise<{
  base: string;
  accent: string;
  backgroundStorageId?: Id<"_storage">;
}> {
  const base = custom.base.trim().toLowerCase();
  const accent = custom.accent.trim().toLowerCase();
  if (!HEX_COLOR.test(base) || !HEX_COLOR.test(accent)) {
    throw new Error("Colors must be 6-digit hex values");
  }

  const backgroundStorageId = custom.backgroundStorageId;
  if (backgroundStorageId) {
    const metadata = await ctx.db.system.get("_storage", backgroundStorageId);
    if (!metadata) {
      throw new Error("Background image was not found");
    }
    if (
      !metadata.contentType ||
      !ALLOWED_BACKGROUND_TYPES.has(metadata.contentType)
    ) {
      throw new Error("Background must be a JPEG, PNG, WebP or AVIF image");
    }
    if (metadata.size > MAX_THEME_BACKGROUND_BYTES) {
      throw new Error("Background image must be 5 MB or smaller");
    }
  }

  return { base, accent, ...(backgroundStorageId ? { backgroundStorageId } : {}) };
}

/** Remove a background blob; a missing blob never fails the caller's save. */
export async function deleteThemeBackground(
  ctx: MutationCtx,
  storageId: Id<"_storage"> | undefined,
): Promise<void> {
  if (!storageId) return;
  try {
    await ctx.storage.delete(storageId);
  } catch {
    // The blob may already be gone; the node itself is still saved.
  }
}
