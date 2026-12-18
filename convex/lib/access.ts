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

  // Public house content is shared equally: every member has full rights to
  // view, edit, delete and manage access. Private content stays limited to its
  // creator and explicit grantees.
  return node.visibility === "public" ? "owner" : "none";
}

function hasExplicitAccess(
  node: {
    ownerId: Id<"users">;
    accessGrants: AccessGrant[];
  },
  userId: Id<"users">,
): boolean {
  return (
    node.ownerId === userId ||
    node.accessGrants.some((item) => item.userId === userId)
  );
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
  let ancestorsAccessible = true;
  for (const ancestor of ancestors) {
    const effective = maxAccess(directAccess(ancestor, userId), inherited);
    if (effective === "none") {
      ancestorsAccessible = false;
    }
    inherited = maxAccess(inherited, cascadeContribution(ancestor, userId));
  }

  const ownDirect = directAccess(folder, userId);
  const explicit = hasExplicitAccess(folder, userId);
  let access = maxAccess(ownDirect, inherited);

  // Public visibility never bypasses an inaccessible ancestor. An explicit
  // grant or ownership on this node does, so sharing a private child directly
  // works even when its parent was not shared.
  if (!explicit && ownDirect === "view" && !ancestorsAccessible) {
    access = inherited;
  }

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
  const ownDirect = directAccess(file, userId);
  const explicit = hasExplicitAccess(file, userId);

  if (parentAccess.access === "none" && !explicit) {
    return "none";
  }

  return maxAccess(ownDirect, parentAccess.inheritedForChildren);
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
      throw new Error("Family member not found");
    }
  }
  return normalized;
}
