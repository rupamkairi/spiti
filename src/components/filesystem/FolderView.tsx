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
import VisibilityBadge from "../ui/VisibilityBadge";
import EditableTitle from "../ui/EditableTitle";
import { Breadcrumbs, CrumbCurrent, CrumbSeparator } from "../ui/Breadcrumbs";
import ChildrenBrowser, { buildChildEntries } from "./ChildrenBrowser";
import ContainerActions from "./ContainerActions";
import { useApplyContainerTheme } from "../theme/ContainerThemeProvider";
import { formatDate, useDocumentTitle } from "@/lib/format";
import { resolveContainerTheme } from "@/lib/containerTheme";

interface FolderViewProps {
  containerId: Id<"folders">;
}

export default function FolderView({ containerId }: FolderViewProps) {
  const navigate = useNavigate();
  const folderData = useQuery(api.functions.folder.getFolder, {
    folderId: containerId,
  });
  useApplyContainerTheme(
    folderData === undefined
      ? null
      : resolveContainerTheme(
          folderData.effectiveTheme.theme,
          folderData.effectiveTheme.themeCustom,
          folderData.effectiveTheme.backgroundUrl,
        ),
  );
  const children = useQuery(api.functions.folder.listChildren, {
    parentId: containerId,
  });
  const trail = useQuery(api.functions.folder.getFolderPath, {
    folderId: containerId,
  });
  const deleteFolder = useMutation(api.functions.folder.deleteFolder);
  const renameFolder = useMutation(api.functions.folder.renameFolder);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createKind, setCreateKind] = useState<"room" | "folder" | "file">(
    "folder",
  );
  const [isAccessOpen, setIsAccessOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useDocumentTitle(folderData?.folder.name ?? "Folder");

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
        <div className="skeleton h-4 w-44 rounded-md" />
        <div className="skeleton h-9 w-64 rounded-lg" />
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    );
  }

  const { folder, access } = folderData;
  const hasTheme =
    resolveContainerTheme(
      folderData.effectiveTheme.theme,
      folderData.effectiveTheme.themeCustom,
      folderData.effectiveTheme.backgroundUrl,
    ) !== undefined;
  const entries = buildChildEntries(children);
  const isEmpty = entries.length === 0;
  const canCreate = access === "owner" || access === "edit";
  const parent = trail.length > 1 ? trail[trail.length - 2] : null;

  const handleDelete = () => {
    if (
      !confirm(
        `Delete “${folder.name}”? This cannot be undone. Only empty folders can be deleted.`,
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
          err instanceof Error ? err.message : "Failed to delete folder",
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
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                hasTheme
                  ? "bg-primary/12 text-primary"
                  : "bg-base-200/80 text-base-content/65"
              }`}
            >
              <Icon name="folder" size={20} />
            </span>
            <EditableTitle
              value={folder.name}
              canEdit={canCreate}
              entityLabel="folder"
              onRename={async (name) => {
                await renameFolder({ folderId: folder._id, name });
              }}
            />
            <VisibilityBadge visibility={folder.visibility} />
            {access === "view" && (
              <span className="rounded-full bg-base-200 px-2.5 py-1 text-xs font-medium text-base-content/65">
                View only
              </span>
            )}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-base-content/65">
            {folder.visibility === "public"
              ? "House — anyone in the house can open, edit, and share this folder."
              : "Private — only you and the people you share it with can open this folder."}
            <span className="text-base-content/65">
              {" "}
              · Created {formatDate(folder.createdAt)}
            </span>
          </p>
        </div>

        <ContainerActions
          folderId={folder._id}
          theme={folder.theme}
          themeCustom={folder.themeCustom}
          backgroundUrl={folderData.themeBackgroundUrl}
          inheritedTheme={folderData.inheritedTheme}
          kind="folder"
          access={access}
          canDelete
          onOpenAccess={() => setIsAccessOpen(true)}
          onDelete={handleDelete}
          onNew={openCreate}
        />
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
          icon="folder"
          title="This folder is empty"
          description={
            canCreate
              ? "Add a room or folder for related things, or create a file to start writing."
              : "Nothing has been added to this folder yet."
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
        <ChildrenBrowser entries={entries} layout="folder" />
      )}

      <CreateNodeModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        parentId={containerId}
        parent={{
          name: folder.name,
          kind: folder.kind,
          isHall: folder.kind === "room" && folder.slug === "hall",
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
