import { useMutation, useQuery } from "convex/react";
import { Fragment, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import CreateNodeModal from "./CreateNodeModal";
import AccessDialog from "../access/AccessDialog";
import Button from "../editors/Buttons";
import Icon from "../ui/Icon";
import EmptyState from "../ui/EmptyState";
import ActionMenu from "../ui/ActionMenu";
import VisibilityBadge from "../ui/VisibilityBadge";
import { Breadcrumbs, CrumbCurrent, CrumbSeparator } from "../ui/Breadcrumbs";
import ChildrenBrowser, { buildChildEntries } from "./ChildrenBrowser";
import { formatDate, useDocumentTitle } from "@/lib/format";

interface RoomViewProps {
  containerId: Id<"folders">;
}

export default function RoomView({ containerId }: RoomViewProps) {
  const navigate = useNavigate();
  const folderData = useQuery(api.functions.folder.getFolder, {
    folderId: containerId,
  });
  const children = useQuery(api.functions.folder.listChildren, {
    parentId: containerId,
  });
  const trail = useQuery(api.functions.folder.getFolderPath, {
    folderId: containerId,
  });
  const deleteFolder = useMutation(api.functions.folder.deleteFolder);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createKind, setCreateKind] = useState<"room" | "folder" | "file">(
    "folder",
  );
  const [isAccessOpen, setIsAccessOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useDocumentTitle(folderData?.folder.name ?? "Room");

  const openCreate = (kind: "room" | "folder" | "file" = "folder") => {
    setCreateKind(kind);
    setIsCreateModalOpen(true);
  };

  if (
    folderData === undefined ||
    children === undefined ||
    trail === undefined
  ) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-4 w-32 rounded-md" />
        <div className="skeleton h-9 w-56 rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="skeleton h-[74px] rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-40 rounded-2xl" />
      </div>
    );
  }

  const { folder, access } = folderData;
  const isHall = folder.slug === "hall";
  const isTopLevelRoom = folder.parentId === null;
  const entries = buildChildEntries(children);
  const isEmpty = entries.length === 0;
  const canCreate = access === "owner" || access === "edit";
  const parent = trail.length > 1 ? trail[trail.length - 2] : null;

  const handleDelete = () => {
    if (
      !confirm(
        `Delete “${folder.name}”? This cannot be undone. Only empty rooms can be deleted.`,
      )
    )
      return;
    setActionError(null);
    void deleteFolder({ folderId: folder._id })
      .then(() => {
        if (!parent) {
          void navigate({ to: "/rooms" });
        } else if (parent.kind === "room") {
          void navigate({
            to: "/rooms/$roomId",
            params: { roomId: parent._id },
          });
        } else {
          void navigate({
            to: "/folders/$folderId",
            params: { folderId: parent._id },
          });
        }
      })
      .catch((err: unknown) => {
        setActionError(
          err instanceof Error ? err.message : "Failed to delete room",
        );
      });
  };

  return (
    <div className="space-y-7">
      <Breadcrumbs>
        <Link to="/rooms" className="transition-colors hover:text-base-content">
          Rooms
        </Link>
        {trail.length === 0 ? (
          <>
            <CrumbSeparator />
            <CrumbCurrent>{folder.name}</CrumbCurrent>
          </>
        ) : (
          trail.map((item, index) => {
            const isLast = index === trail.length - 1;
            return (
              <Fragment key={item._id}>
                <CrumbSeparator />
                {isLast ? (
                  <CrumbCurrent>{item.name}</CrumbCurrent>
                ) : item.kind === "room" ? (
                  <Link
                    to="/rooms/$roomId"
                    params={{ roomId: item._id }}
                    className="transition-colors hover:text-base-content"
                  >
                    {item.name}
                  </Link>
                ) : (
                  <Link
                    to="/folders/$folderId"
                    params={{ folderId: item._id }}
                    className="transition-colors hover:text-base-content"
                  >
                    {item.name}
                  </Link>
                )}
              </Fragment>
            );
          })
        )}
      </Breadcrumbs>

      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Icon name={isHall ? "home" : "door"} size={20} />
            </span>
            <h1 className="min-w-0 break-words font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
              {folder.name}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-base-200 px-2.5 py-1 text-xs font-medium text-base-content/65">
              <Icon name="door" size={13} />
              Room
            </span>
            <VisibilityBadge visibility={folder.visibility} />
            {access === "view" && (
              <span className="rounded-full bg-base-200 px-2.5 py-1 text-xs font-medium text-base-content/65">
                View only
              </span>
            )}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-base-content/65">
            {isHall
              ? "The front door of the house. Everyone can step in and see what is here."
              : `${folder.visibility === "public" ? "Anyone in the house can open this room." : "Only you and the people you share it with can open this room."} · Created ${formatDate(folder.createdAt)}`}
          </p>
        </div>

        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            <ActionMenu
              label="New"
              items={[
                {
                  label: "Room",
                  description: "Create a room inside here, with its own page",
                  icon: "door",
                  onSelect: () => openCreate("room"),
                },
                {
                  label: "Folder",
                  description: "Group related files and folders together",
                  icon: "folder",
                  onSelect: () => openCreate("folder"),
                },
                {
                  label: "File",
                  description: "A page for writing, with room for objects",
                  icon: "file",
                  onSelect: () => openCreate("file"),
                },
              ]}
            />
          </div>
        )}
      </header>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
        >
          {actionError}
        </div>
      )}

      {isEmpty ? (
        <EmptyState
          icon="door"
          title={`Nothing in ${folder.name} yet`}
          description={
            canCreate
              ? "Start with a room or folder to group things together, or a file to write something down."
              : "Nothing has been added to this room yet."
          }
        >
          {canCreate && (
            <>
              <Button
                className="btn btn-outline gap-2"
                onClick={() => openCreate("room")}
              >
                <Icon name="door" size={16} />
                New room
              </Button>
              <Button
                className="btn btn-outline gap-2"
                onClick={() => openCreate("folder")}
              >
                <Icon name="folder" size={16} />
                New folder
              </Button>
              <Button
                className="btn btn-primary gap-2"
                onClick={() => openCreate("file")}
              >
                <Icon name="plus" size={16} />
                New file
              </Button>
            </>
          )}
        </EmptyState>
      ) : (
        <ChildrenBrowser entries={entries} layout="room" />
      )}

      {access === "owner" && (
        <section className="mt-12 border-t border-base-300/70 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold">
                Sharing & removal
              </h2>
              <p className="mt-1 max-w-xl text-sm text-base-content/65">
                {isTopLevelRoom
                  ? "Change who can open this room. Top-level rooms stay in the house."
                  : "Change who can open this room, or delete it once it is empty."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="btn btn-outline gap-2"
                onClick={() => setIsAccessOpen(true)}
              >
                <Icon name="users" size={16} />
                Access
              </Button>
              {!isTopLevelRoom && (
                <Button
                  className="btn btn-ghost gap-2 text-error hover:bg-error/10"
                  onClick={handleDelete}
                >
                  <Icon name="trash" size={16} />
                  Delete room
                </Button>
              )}
            </div>
          </div>
        </section>
      )}

      <CreateNodeModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        parentId={containerId}
        parent={{
          name: folder.name,
          kind: folder.kind,
          isHall,
          visibility: folder.visibility,
        }}
        initialKind={createKind}
      />

      {isAccessOpen && (
        <AccessDialog
          targetType="folder"
          targetId={folder._id}
          ownerId={folder.ownerId}
          visibility={folder.visibility}
          accessGrants={folder.accessGrants}
          onClose={() => setIsAccessOpen(false)}
        />
      )}
    </div>
  );
}
