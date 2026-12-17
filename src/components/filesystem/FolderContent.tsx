import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import CardBase from "../cards/CardBase";
import CreateNodeModal from "./CreateNodeModal";
import AccessDialog from "../access/AccessDialog";
import Button from "../editors/Buttons";

interface FolderContentProps {
  containerId: Id<"folders">;
}

export default function FolderContent({ containerId }: FolderContentProps) {
  const navigate = useNavigate();
  const folderData = useQuery(api.functions.folder.getFolder, {
    folderId: containerId,
  });
  const folders = useQuery(api.functions.folder.listFolders, {
    parentId: containerId,
  });
  const files = useQuery(api.functions.file.listFiles, {
    folderId: containerId,
  });
  const deleteFolder = useMutation(api.functions.folder.deleteFolder);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAccessOpen, setIsAccessOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (
    folderData === undefined ||
    folders === undefined ||
    files === undefined
  ) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  const { folder, access } = folderData;
  const isRoom = folder.kind === "room";
  const isEmpty = folders.length === 0 && files.length === 0;

  const handleDelete = () => {
    if (!confirm(`Are you sure you want to delete "${folder.name}"?`)) return;
    setActionError(null);
    void deleteFolder({ folderId: folder._id })
      .then(() => navigate({ to: "/rooms" }))
      .catch((err: unknown) => {
        setActionError(
          err instanceof Error ? err.message : "Failed to delete folder",
        );
      });
  };

  return (
    <div className="space-y-6">
      <div className="text-sm">
        <Link to="/rooms" className="link link-hover text-base-content/60">
          ← Rooms
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-semibold">{folder.name}</h1>
          <span className="badge badge-outline">
            {isRoom ? "Room" : "Folder"}
          </span>
          {!isRoom && (
            <span
              className={`badge ${
                folder.visibility === "public"
                  ? "badge-success"
                  : "badge-ghost"
              }`}
            >
              {folder.visibility === "public" ? "Public" : "Private"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isRoom && access === "owner" && (
            <>
              <Button
                className="btn btn-outline"
                onClick={() => setIsAccessOpen(true)}
              >
                Access
              </Button>
              <Button
                className="btn btn-error btn-outline"
                onClick={handleDelete}
              >
                Delete
              </Button>
            </>
          )}
          <Button
            className="btn btn-primary"
            onClick={() => setIsCreateModalOpen(true)}
          >
            Create New
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="alert alert-error text-sm">
          <span>{actionError}</span>
        </div>
      )}

      {isEmpty ? (
        <div className="text-center py-12 bg-base-200 rounded-lg border-2 border-dashed border-base-300">
          <p className="text-base-content/60">
            {isRoom ? "This room is empty" : "This folder is empty"}
          </p>
          <Button
            className="btn btn-link btn-sm mt-2"
            onClick={() => setIsCreateModalOpen(true)}
          >
            Create something
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {folders.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-base-content/50 uppercase tracking-wider">
                Folders
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {folders.map((folder) => (
                  <Link
                    key={folder._id}
                    to="/folders/$folderId"
                    params={{ folderId: folder._id }}
                    className="block group"
                  >
                    <CardBase id={folder._id} title={folder.name} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {files.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-base-content/50 uppercase tracking-wider">
                Files
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {files.map((file) => (
                  <Link
                    key={file._id}
                    to="/files/$fileId"
                    params={{ fileId: file._id }}
                    className="block group"
                  >
                    <CardBase id={file._id} title={file.name} />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <CreateNodeModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        parentId={containerId}
      />

      {isAccessOpen && !isRoom && (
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
