import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { Link } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import Icon, { type IconName } from "@/components/ui/Icon";
import VisibilityBadge from "@/components/ui/VisibilityBadge";
import { AvatarStack, type AvatarPerson } from "@/components/ui/MemberAvatar";
import { formatDate } from "@/lib/format";
import { fileKindMeta, resolveFileKind, type FileKind } from "@/lib/fileKind";

type AccessGrant = {
  userId: Id<"users">;
  level: "view" | "edit";
};

type BaseChild = {
  name: string;
  visibility: "public" | "private";
  ownerId: Id<"users">;
  accessGrants: AccessGrant[];
  createdAt: string;
  updatedAt: string | null;
};

export type ChildEntry =
  | (BaseChild & { kind: "room"; id: Id<"folders"> })
  | (BaseChild & { kind: "folder"; id: Id<"folders"> })
  | (BaseChild & {
      kind: "file";
      id: Id<"files">;
      fileKind: FileKind;
    });

type FolderRow = {
  _id: Id<"folders">;
  name: string;
  visibility: "public" | "private";
  ownerId: Id<"users">;
  accessGrants: AccessGrant[];
  createdAt: string;
  updatedAt: string | null;
};

type FileRow = {
  _id: Id<"files">;
  name: string;
  visibility: "public" | "private";
  ownerId: Id<"users">;
  accessGrants: AccessGrant[];
  kind?: string | null;
  createdAt: string;
  updatedAt: string | null;
};

type MemberInfo = {
  _id: Id<"users">;
  name: string | null;
  nickname: string | null;
  username: string | null;
  role: "owner" | "member";
};

export function buildChildEntries(data: {
  rooms: Array<FolderRow>;
  folders: Array<FolderRow>;
  files: Array<FileRow>;
}): ChildEntry[] {
  return [
    ...data.rooms.map((room): ChildEntry => ({
      kind: "room",
      id: room._id,
      name: room.name,
      visibility: room.visibility,
      ownerId: room.ownerId,
      accessGrants: room.accessGrants,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    })),
    ...data.folders.map((folder): ChildEntry => ({
      kind: "folder",
      id: folder._id,
      name: folder.name,
      visibility: folder.visibility,
      ownerId: folder.ownerId,
      accessGrants: folder.accessGrants,
      createdAt: folder.createdAt,
      updatedAt: folder.updatedAt,
    })),
    ...data.files.map((file): ChildEntry => ({
      kind: "file",
      id: file._id,
      name: file.name,
      visibility: file.visibility,
      ownerId: file.ownerId,
      accessGrants: file.accessGrants,
      fileKind: resolveFileKind(file.kind),
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    })),
  ];
}

type SortKey = "name-asc" | "name-desc" | "date-desc" | "date-asc";

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "name-asc", label: "Name · A to Z" },
  { value: "name-desc", label: "Name · Z to A" },
  { value: "date-desc", label: "Date · Newest first" },
  { value: "date-asc", label: "Date · Oldest first" },
];

const GROUP_KEY = "spiti.children.grouped";
const SORT_KEY = "spiti.children.sort";

function readGroupedPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(GROUP_KEY);
    if (stored === "true") return true;
    if (stored === "false") return false;
  } catch {
    // Storage unavailable; use default.
  }
  return true;
}

function readSortPreference(): SortKey {
  if (typeof window === "undefined") return "name-asc";
  try {
    const stored = window.localStorage.getItem(SORT_KEY);
    if (SORT_OPTIONS.some((option) => option.value === stored)) {
      return stored as SortKey;
    }
  } catch {
    // Storage unavailable; use default.
  }
  return "name-asc";
}

function sortEntries(entries: ChildEntry[], sort: SortKey): ChildEntry[] {
  const copy = [...entries];
  copy.sort((a, b) => {
    const nameCompare = a.name.localeCompare(b.name, undefined, {
      sensitivity: "base",
      numeric: true,
    });

    if (sort === "name-asc") return nameCompare;
    if (sort === "name-desc") return -nameCompare;

    if (a.createdAt !== b.createdAt) {
      return sort === "date-desc"
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt);
    }
    return nameCompare;
  });
  return copy;
}

type KindVisual = {
  icon: IconName;
  label: string;
  tileClass: string;
  eyebrowClass: string;
  glowClass: string;
  pillClass: string;
};

function kindVisual(entry: ChildEntry): KindVisual {
  if (entry.kind === "room") {
    return {
      icon: "door",
      label: "Room",
      tileClass: "bg-primary/12 text-primary",
      eyebrowClass: "text-primary/80",
      glowClass: "bg-primary/[0.07]",
      pillClass: "bg-primary/10 text-primary",
    };
  }
  if (entry.kind === "folder") {
    return {
      icon: "folder",
      label: "Folder",
      tileClass: "bg-base-200/80 text-base-content/70",
      eyebrowClass: "text-base-content/50",
      glowClass: "bg-base-200/60",
      pillClass: "bg-base-200 text-base-content/65",
    };
  }
  const meta = fileKindMeta(entry.fileKind);
  if (meta.kind === "board") {
    return {
      icon: "board",
      label: "Board",
      tileClass: "bg-accent/12 text-accent",
      eyebrowClass: "text-accent/80",
      glowClass: "bg-accent/[0.07]",
      pillClass: "bg-accent/10 text-accent",
    };
  }
  if (meta.kind === "album") {
    return {
      icon: "album",
      label: "Album",
      tileClass: "bg-secondary/12 text-secondary",
      eyebrowClass: "text-secondary/80",
      glowClass: "bg-secondary/[0.07]",
      pillClass: "bg-secondary/10 text-secondary",
    };
  }
  return {
    icon: "file",
    label: "File",
    tileClass: "bg-base-200/70 text-base-content/65",
    eyebrowClass: "text-base-content/50",
    glowClass: "bg-base-200/50",
    pillClass: "bg-base-200 text-base-content/65",
  };
}

function peopleLabel(entry: ChildEntry, people: AvatarPerson[]): string {
  if (people.length === 0) return "";
  const [owner, ...sharedWith] = people;
  if (entry.visibility === "private") {
    if (sharedWith.length === 0) {
      return `Only ${owner.name} has access`;
    }
    return `${owner.name} and ${sharedWith.map((person) => person.name).join(", ")} have access`;
  }
  return `Created by ${owner.name}`;
}

function ChildLink({
  entry,
  className,
  children,
}: {
  entry: ChildEntry;
  className: string;
  children: ReactNode;
}) {
  if (entry.kind === "file") {
    return (
      <Link
        to="/files/$fileId"
        params={{ fileId: entry.id }}
        className={className}
      >
        {children}
      </Link>
    );
  }
  if (entry.kind === "room") {
    return (
      <Link
        to="/rooms/$roomId"
        params={{ roomId: entry.id }}
        className={className}
      >
        {children}
      </Link>
    );
  }
  return (
    <Link
      to="/folders/$folderId"
      params={{ folderId: entry.id }}
      className={className}
    >
      {children}
    </Link>
  );
}

function ChildTile({
  entry,
  people,
}: {
  entry: ChildEntry;
  people: AvatarPerson[];
}) {
  const visual = kindVisual(entry);
  return (
    <ChildLink
      entry={entry}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 p-4 transition-colors hover:border-primary/35 hover:bg-base-200/25"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full ${visual.glowClass}`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${visual.tileClass}`}
        >
          <Icon name={visual.icon} size={21} />
        </span>
        <VisibilityBadge visibility={entry.visibility} />
      </div>
      <div className="relative mt-5 min-w-0">
        <p
          className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${visual.eyebrowClass}`}
        >
          {visual.label}
        </p>
        <h3 className="mt-1 truncate font-display text-[19px] font-semibold leading-snug tracking-[-0.015em]">
          {entry.name}
        </h3>
      </div>
      <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-base-300/60 pt-3">
        {people.length > 0 ? (
          <AvatarStack
            people={people}
            max={4}
            size="sm"
            label={peopleLabel(entry, people)}
          />
        ) : (
          <span className="h-7" />
        )}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-base-content/60 transition-colors group-hover:text-primary">
          Open
          <Icon
            name="arrowRight"
            size={14}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </ChildLink>
  );
}

function ChildRow({
  entry,
  people,
  showKind = false,
}: {
  entry: ChildEntry;
  people: AvatarPerson[];
  showKind?: boolean;
}) {
  const visual = kindVisual(entry);
  const showKindPill =
    showKind || (entry.kind === "file" && entry.fileKind !== "file");
  return (
    <ChildLink
      entry={entry}
      className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-base-200/50"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${visual.tileClass}`}
      >
        <Icon name={visual.icon} size={18} />
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="truncate text-[15px] font-medium">{entry.name}</span>
        {showKindPill && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${visual.pillClass}`}
          >
            {visual.label}
          </span>
        )}
      </span>
      {people.length > 0 && (
        <AvatarStack
          people={people}
          max={3}
          size="xs"
          label={peopleLabel(entry, people)}
        />
      )}
      <span className="hidden shrink-0 sm:inline-flex">
        <VisibilityBadge visibility={entry.visibility} />
      </span>
      <span className="hidden shrink-0 text-xs text-base-content/65 md:block">
        Updated {formatDate(entry.updatedAt ?? entry.createdAt)}
      </span>
      <Icon
        name="chevronRight"
        size={16}
        className="shrink-0 text-base-content/30 transition-transform group-hover:translate-x-0.5"
      />
    </ChildLink>
  );
}

function SectionHeading({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <h2 className="font-display text-lg font-semibold">{label}</h2>
      <span className="text-sm text-base-content/65">{count}</span>
    </div>
  );
}

type ChildrenBrowserProps = {
  entries: ChildEntry[];
  layout: "room" | "folder";
};

export default function ChildrenBrowser({
  entries,
  layout,
}: ChildrenBrowserProps) {
  const [grouped, setGrouped] = useState(readGroupedPreference);
  const [sort, setSort] = useState<SortKey>(readSortPreference);
  const members = useQuery(api.functions.user.listMembers);

  const memberById = useMemo(() => {
    const map = new Map<string, MemberInfo>();
    for (const member of members ?? []) {
      map.set(member._id, member);
    }
    return map;
  }, [members]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GROUP_KEY, String(grouped));
    } catch {
      // Ignore storage failures; the choice still applies for this session.
    }
  }, [grouped]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SORT_KEY, sort);
    } catch {
      // Ignore storage failures; the choice still applies for this session.
    }
  }, [sort]);

  const sorted = sortEntries(entries, sort);
  const rooms = sorted.filter((entry) => entry.kind === "room");
  const folders = sorted.filter((entry) => entry.kind === "folder");
  const files = sorted.filter((entry) => entry.kind === "file");

  const peopleFor = (entry: ChildEntry): AvatarPerson[] => {
    const userIds: Id<"users">[] = [entry.ownerId];
    if (entry.visibility === "private") {
      for (const grant of entry.accessGrants) {
        if (!userIds.includes(grant.userId)) {
          userIds.push(grant.userId);
        }
      }
    }
    return userIds.flatMap((userId) => {
      const member = memberById.get(userId);
      if (!member) return [];
      return [
        {
          id: userId,
          name:
            member.nickname ??
            member.name ??
            member.username ??
            "Family member",
          seed: userId,
        },
      ];
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-base-content/65">
          {entries.length} {entries.length === 1 ? "item" : "items"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={grouped}
            onClick={() => setGrouped((value) => !value)}
            className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors ${
              grouped
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-base-300/70 bg-base-100 text-base-content/65 hover:text-base-content"
            }`}
          >
            <Icon name="grid" size={15} />
            Group by type
          </button>
          <label className="relative inline-flex items-center">
            <span className="sr-only">Sort items</span>
            <Icon
              name="sort"
              size={15}
              className="pointer-events-none absolute left-3 text-base-content/65"
            />
            <select
              aria-label="Sort items"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="select h-9 min-h-0 w-52 rounded-lg border-base-300/70 bg-base-100 pl-9 pr-8 text-sm"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {layout === "room" ? (
        grouped ? (
          <div className="space-y-10">
            {rooms.length > 0 && (
              <section className="space-y-4">
                <SectionHeading label="Rooms" count={rooms.length} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {rooms.map((entry) => (
                    <ChildTile
                      key={`${entry.kind}-${entry.id}`}
                      entry={entry}
                      people={peopleFor(entry)}
                    />
                  ))}
                </div>
              </section>
            )}
            {folders.length > 0 && (
              <section className="space-y-4">
                <SectionHeading label="Folders" count={folders.length} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {folders.map((entry) => (
                    <ChildTile
                      key={`${entry.kind}-${entry.id}`}
                      entry={entry}
                      people={peopleFor(entry)}
                    />
                  ))}
                </div>
              </section>
            )}
            {files.length > 0 && (
              <section className="space-y-4">
                <SectionHeading label="Files" count={files.length} />
                <ul className="divide-y divide-base-300/60 overflow-hidden rounded-2xl border border-base-300/70 bg-base-100">
                  {files.map((entry) => (
                    <li key={`${entry.kind}-${entry.id}`}>
                      <ChildRow entry={entry} people={peopleFor(entry)} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-base-300/60 overflow-hidden rounded-2xl border border-base-300/70 bg-base-100">
            {sorted.map((entry) => (
              <li key={`${entry.kind}-${entry.id}`}>
                <ChildRow entry={entry} people={peopleFor(entry)} showKind />
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100">
          {grouped ? (
            [
              { key: "room", label: "Rooms", items: rooms },
              { key: "folder", label: "Folders", items: folders },
              { key: "file", label: "Files", items: files },
            ]
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <section
                  key={group.key}
                  aria-label={group.label}
                  className="border-t border-base-300/60 first:border-t-0"
                >
                  <div className="flex items-center gap-2 border-b border-base-300/60 bg-base-200/40 px-4 py-2.5 text-sm font-medium text-base-content/65">
                    {group.label}
                    <span className="text-xs font-normal text-base-content/65">
                      {group.items.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-base-300/60">
                    {group.items.map((entry) => (
                      <li key={`${entry.kind}-${entry.id}`}>
                        <ChildRow entry={entry} people={peopleFor(entry)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-base-300/60 bg-base-200/40 px-4 py-2.5 text-sm font-medium text-base-content/65">
                All items
                <span className="text-xs font-normal text-base-content/65">
                  {sorted.length}
                </span>
              </div>
              <ul className="divide-y divide-base-300/60">
                {sorted.map((entry) => (
                  <li key={`${entry.kind}-${entry.id}`}>
                    <ChildRow
                      entry={entry}
                      people={peopleFor(entry)}
                      showKind
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
