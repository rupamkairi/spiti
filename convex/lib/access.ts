import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

export type AccessLevel = "view" | "edit";
export type EffectiveAccess = "none" | AccessLevel | "owner";

export type AccessGrant = {
  userId: Id<"users">;
  level: AccessLevel;
};

const ACCESS_RANK: Record<EffectiveAccess, number> = {
  none: 0,
  view: 1,
  edit: 2,
  owner: 3,
};

export function maxAccess(
  first: EffectiveAccess,
  second: EffectiveAccess,
): EffectiveAccess {
  return ACCESS_RANK[first] >= ACCESS_RANK[second] ? first : second;
}

export function canView(access: EffectiveAccess): boolean {
  return access !== "none";
}

export function canEdit(access: EffectiveAccess): boolean {
  return access === "edit" || access === "owner";
}

function directAccess(
  node: {
    ownerId: Id<"users">;
    visibility: "public" | "private";
    accessGrants: AccessGrant[];
  },
  userId: Id<"users">,
): EffectiveAccess {
  if (node.ownerId === userId) {
    return "owner";
  }

  const grant = node.accessGrants.find((item) => item.userId === userId);
  if (grant) {
    return grant.level;
  }

  return node.visibility === "public" ? "view" : "none";
}

// Visibility itself never cascades. Only explicit grants and folder ownership
// carry down to descendants; rooms are shared containers and never cascade.
function cascadeContribution(
  folder: Doc<"folders">,
  userId: Id<"users">,
): EffectiveAccess {
  if (folder.kind === "room") {
    return "none";
  }
  if (folder.ownerId === userId) {
    return "edit";
  }
  const grant = folder.accessGrants.find((item) => item.userId === userId);
  return grant ? grant.level : "none";
}

async function evaluateFolder(
  ctx: QueryCtx,
  userId: Id<"users">,
  folder: Doc<"folders">,
): Promise<{ access: EffectiveAccess; inheritedForChildren: EffectiveAccess }> {
  const ancestors: Doc<"folders">[] = [];
  const seen = new Set<Id<"folders">>();
  let current: Doc<"folders"> = folder;

  while (current.parentId !== null) {
    if (seen.has(current.parentId)) {
      return { access: "none", inheritedForChildren: "none" };
    }
    seen.add(current.parentId);

    const parent = await ctx.db.get("folders", current.parentId);
    if (!parent) {
      return { access: "none", inheritedForChildren: "none" };
    }
    ancestors.unshift(parent);
    current = parent;
  }

  let inherited: EffectiveAccess = "none";
  for (const ancestor of ancestors) {
    const effective = maxAccess(directAccess(ancestor, userId), inherited);
    if (effective === "none") {
      return { access: "none", inheritedForChildren: "none" };
    }
    inherited = maxAccess(inherited, cascadeContribution(ancestor, userId));
  }

  const access = maxAccess(directAccess(folder, userId), inherited);
  const inheritedForChildren = maxAccess(
    inherited,
    cascadeContribution(folder, userId),
  );
  return { access, inheritedForChildren };
}

export async function getFolderAccess(
  ctx: QueryCtx,
  userId: Id<"users">,
  folder: Doc<"folders">,
): Promise<EffectiveAccess> {
  return (await evaluateFolder(ctx, userId, folder)).access;
}

export async function getFileAccess(
  ctx: QueryCtx,
  userId: Id<"users">,
  file: Doc<"files">,
): Promise<EffectiveAccess> {
  const parent = await ctx.db.get("folders", file.parentId);
  if (!parent) {
    return "none";
  }

  const parentAccess = await evaluateFolder(ctx, userId, parent);
  if (parentAccess.access === "none") {
    return "none";
  }

  return maxAccess(
    directAccess(file, userId),
    parentAccess.inheritedForChildren,
  );
}

export function defaultChildVisibility(
  parent: Doc<"folders">,
): "public" | "private" {
  if (parent.kind === "room") {
    return parent.slug === "hall" ? "public" : "private";
  }
  return parent.visibility;
}

export function normalizeAccessGrants(
  grants: AccessGrant[],
  ownerId: Id<"users">,
): AccessGrant[] {
  const levels = new Map<Id<"users">, AccessLevel>();

  for (const grant of grants) {
    if (grant.userId === ownerId) {
      continue;
    }
    const existing = levels.get(grant.userId);
    if (!existing || ACCESS_RANK[grant.level] > ACCESS_RANK[existing]) {
      levels.set(grant.userId, grant.level);
    }
  }

  return Array.from(levels, ([userId, level]) => ({ userId, level }));
}

export async function prepareAccessGrants(
  ctx: MutationCtx,
  ownerId: Id<"users">,
  grants: AccessGrant[],
): Promise<AccessGrant[]> {
  const normalized = normalizeAccessGrants(grants, ownerId);
  for (const grant of normalized) {
    const user = await ctx.db.get("users", grant.userId);
    if (!user) {
      throw new Error("User not found");
    }
  }
  return normalized;
}
