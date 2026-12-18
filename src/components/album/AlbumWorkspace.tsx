import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
} from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { InheritedTheme } from "@/components/theme/ContainerThemePicker";
import Button from "@/components/editors/Buttons";
import Icon from "@/components/ui/Icon";
import ItemWorkspace from "@/components/filesystem/ItemWorkspace";
import { objectTypeLabel } from "@/lib/format";

type AlbumWorkspaceProps = {
  file: Doc<"files">;
  access: "none" | "view" | "edit" | "owner";
  themeBackgroundUrl: string | null;
  inheritedTheme: InheritedTheme | null;
};

function albumTileLabel(type: string): string {
  if (type.startsWith("image/")) return "Photo";
  if (type.startsWith("video/")) return "Video";
  if (type.startsWith("audio/")) return "Audio";
  if (type.startsWith("link/")) return "Link";
  if (type === "application/pdf") return "PDF";
  return objectTypeLabel(type);
}

function albumTileIcon(type: string): "image" | "video" | "music" | "link" | "file" {
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "music";
  if (type.startsWith("link/")) return "link";
  return "file";
}

export default function AlbumWorkspace({
  file,
  access,
  themeBackgroundUrl,
  inheritedTheme,
}: AlbumWorkspaceProps) {
  const objects = useQuery(api.functions.file.getFileObjects, {
    fileId: file._id,
  });
  const generateUploadUrl = useMutation(api.functions.object.generateUploadUrl);
  const saveObject = useMutation(api.functions.object.saveObject);
  const attachObjectToFile = useMutation(api.functions.file.attachObjectToFile);
  const detachObjectFromFile = useMutation(
    api.functions.file.detachObjectFromFile,
  );

  const canEdit = access === "edit" || access === "owner";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [uploading, setUploading] = useState(0);
  const [removingId, setRemovingId] = useState<Id<"objects"> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isFileDragOver, setIsFileDragOver] = useState(false);

  const uploadFiles = async (files: File[]) => {
    if (files.length === 0) return;

    setError(null);
    setUploading(files.length);
    let remaining = files.length;
    for (const uploadFile of files) {
      try {
        const uploadUrl = await generateUploadUrl({});
        const response = await fetch(uploadUrl, {
          method: "POST",
          headers: {
            "Content-Type": uploadFile.type || "application/octet-stream",
          },
          body: uploadFile,
        });
        if (!response.ok) {
          throw new Error(`Upload failed for ${uploadFile.name}`);
        }
        const { storageId } = (await response.json()) as {
          storageId: string;
        };
        const objectId = await saveObject({
          storageId: storageId as Id<"_storage">,
          name: uploadFile.name,
          type: uploadFile.type || "application/octet-stream",
        });
        await attachObjectToFile({ fileId: file._id, objectId });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not upload this file",
        );
      }
      remaining -= 1;
      setUploading(remaining);
    }
  };

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    void uploadFiles(files);
  };

  const hasDraggedFiles = (event: ReactDragEvent<HTMLDivElement>) =>
    Array.from(event.dataTransfer.types).includes("Files");

  const handleDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit || !hasDraggedFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsFileDragOver(true);
  };

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit || !hasDraggedFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsFileDragOver(false);
    }
  };

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsFileDragOver(false);
    const dropped = Array.from(event.dataTransfer.files);
    if (dropped.length === 0) return;
    const mediaFiles = dropped.filter(
      (file) =>
        file.type.startsWith("image/") ||
        file.type.startsWith("video/") ||
        file.type.startsWith("audio/"),
    );
    if (mediaFiles.length === 0) {
      setError("Only photos, videos and audio can be added to an album.");
      return;
    }
    if (mediaFiles.length < dropped.length) {
      setError(
        "Some files were skipped because they are not photos, videos or audio.",
      );
    }
    void uploadFiles(mediaFiles);
  };

  const handleRemove = (objectId: Id<"objects">) => {
    if (removingId) return;
    setRemovingId(objectId);
    setError(null);
    void detachObjectFromFile({ fileId: file._id, objectId })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Could not remove this item",
        );
      })
      .finally(() => setRemovingId(null));
  };

  return (
    <ItemWorkspace
      file={file}
      access={access}
      themeBackgroundUrl={themeBackgroundUrl}
      inheritedTheme={inheritedTheme}
      kindLabel="Album"
      kindIcon="album"
    >
      <div
        className={`relative space-y-5 rounded-2xl transition-colors ${
          isFileDragOver ? "ring-2 ring-primary/30" : ""
        }`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="btn btn-primary gap-2"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading > 0}
            >
              {uploading > 0 ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Icon name="upload" size={16} />
              )}
              {uploading > 0 ? `Uploading ${uploading}…` : "Upload media"}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,audio/*"
              className="hidden"
              onChange={handleUpload}
            />
            <span className="text-xs text-base-content/55">
              Photos, videos and audio stay together here. Drag and drop files
              to upload.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-sm text-error"
          >
            {error}
          </div>
        )}

        {objects === undefined ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="skeleton aspect-square rounded-2xl" />
            ))}
          </div>
        ) : objects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 bg-base-200/35 px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-base-200 text-base-content/65">
              <Icon name="album" size={22} />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold">
              This album is empty
            </h3>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-base-content/65">
              {canEdit
                ? "Upload photos, videos or audio to collect them here."
                : "Nothing has been added to this album yet."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {objects.map((object) => (
              <AlbumTile
                key={object._id}
                object={object}
                canEdit={canEdit}
                removing={removingId === object._id}
                onRemove={() => handleRemove(object._id)}
              />
            ))}
          </div>
        )}

        {isFileDragOver && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-primary/60 bg-base-100/85 p-6 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon name="upload" size={20} />
              </span>
              <p className="text-sm font-semibold">Drop media to upload</p>
              <p className="text-xs text-base-content/60">
                Photos, videos and audio will be added to this album.
              </p>
            </div>
          </div>
        )}
      </div>
    </ItemWorkspace>
  );
}

type AlbumObject = Omit<Doc<"objects">, "url"> & {
  url: string | null | undefined;
};

function AlbumTile({
  object,
  canEdit,
  removing,
  onRemove,
}: {
  object: AlbumObject;
  canEdit: boolean;
  removing: boolean;
  onRemove: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const type = object.type;
  const url = object.url;
  const label = albumTileLabel(type);
  const isImage = type.startsWith("image/") && url && !imageFailed;
  const isVideo = type.startsWith("video/") && url;
  const isAudio = type.startsWith("audio/") && url;

  return (
    <figure className="group overflow-hidden rounded-2xl border border-base-300/70 bg-base-100">
      <div className="relative aspect-square overflow-hidden bg-base-200">
        {isImage ? (
          <a
            href={object.url ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="block h-full w-full"
            title="Open image"
          >
            <img
              src={object.url ?? undefined}
              alt={object.name}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover"
            />
          </a>
        ) : isVideo ? (
          <video
            controls
            preload="metadata"
            className="h-full w-full bg-black object-contain"
          >
            <source src={object.url ?? undefined} type={type} />
          </video>
        ) : isAudio ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-base-200/70 p-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon name="music" size={22} />
            </span>
            <audio controls preload="metadata" className="w-full">
              <source src={object.url ?? undefined} type={type} />
            </audio>
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-base-content/60">
            <Icon name={albumTileIcon(type)} size={28} />
            <span className="text-xs font-medium">{label}</span>
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="link link-primary text-[11px]"
              >
                Open
              </a>
            )}
          </div>
        )}

        {canEdit && (
          <button
            type="button"
            onClick={onRemove}
            disabled={removing}
            aria-label={`Remove ${object.name} from album`}
            title="Remove from album"
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg border border-base-300/70 bg-base-100/90 text-base-content/65 shadow-sm backdrop-blur transition-colors hover:bg-error/10 hover:text-error disabled:opacity-50"
          >
            {removing ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <Icon name="x" size={15} />
            )}
          </button>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-2 border-t border-base-300/60 px-3 py-2.5">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">
            {object.name}
          </span>
          <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.1em] text-base-content/50">
            {label}
          </span>
        </span>
        <Icon name={albumTileIcon(type)} size={15} className="shrink-0 text-base-content/45" />
      </figcaption>
    </figure>
  );
}
