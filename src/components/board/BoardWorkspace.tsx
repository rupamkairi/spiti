import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { InheritedTheme } from "@/components/theme/ContainerThemePicker";
import Button from "@/components/editors/Buttons";
import Icon from "@/components/ui/Icon";
import ItemWorkspace from "@/components/filesystem/ItemWorkspace";
import { useLinkObject } from "@/components/cards/useLinkObject";
import { useObjectUpload } from "@/components/cards/useObjectUpload";
import BoardCard from "./BoardCard";

type BoardWorkspaceProps = {
  file: Doc<"files">;
  access: "none" | "view" | "edit" | "owner";
  themeBackgroundUrl: string | null;
  inheritedTheme: InheritedTheme | null;
};

type ViewportState = {
  x: number;
  y: number;
  zoom: number;
};

const DEFAULT_VIEW: ViewportState = { x: 60, y: 48, zoom: 1 };
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.5;
const GRID_STEP = 24;
const SNAP_KEY = "spiti.board.snap";

function readSnapPreference(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(SNAP_KEY);
    if (stored === "true") return true;
    if (stored === "false") return false;
  } catch {
    // Storage unavailable; use default.
  }
  return true;
}

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export default function BoardWorkspace({
  file,
  access,
  themeBackgroundUrl,
  inheritedTheme,
}: BoardWorkspaceProps) {
  const items = useQuery(api.functions.board.listBoardItems, {
    fileId: file._id,
  });
  const addBoardItem = useMutation(api.functions.board.addBoardItem);
  const moveBoardItem = useMutation(api.functions.board.moveBoardItem);
  const updateBoardItem = useMutation(api.functions.board.updateBoardItem);
  const removeBoardItem = useMutation(api.functions.board.removeBoardItem);
  const uploadObject = useObjectUpload();
  const createLinkObject = useLinkObject();

  const canEdit = access === "edit" || access === "owner";

  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const placementRef = useRef(0);
  const panRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [view, setView] = useState<ViewportState>(DEFAULT_VIEW);
  const [isPanning, setIsPanning] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(readSnapPreference);
  const [error, setError] = useState<string | null>(null);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(0);
  const [addingNote, setAddingNote] = useState(false);
  const [isFileDragOver, setIsFileDragOver] = useState(false);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(SNAP_KEY, String(snapToGrid));
    } catch {
      // Storage unavailable; preference stays for this session only.
    }
  }, [snapToGrid]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      setView((previous) => {
        const zoom = clampZoom(previous.zoom * factor);
        const worldX = (px - previous.x) / previous.zoom;
        const worldY = (py - previous.y) / previous.zoom;
        return {
          x: px - worldX * zoom,
          y: py - worldY * zoom,
          zoom,
        };
      });
    };
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, []);

  const zoomBy = (factor: number) => {
    const element = viewportRef.current;
    const rect = element?.getBoundingClientRect();
    const px = rect ? rect.width / 2 : 0;
    const py = rect ? rect.height / 2 : 0;
    setView((previous) => {
      const zoom = clampZoom(previous.zoom * factor);
      const worldX = (px - previous.x) / previous.zoom;
      const worldY = (py - previous.y) / previous.zoom;
      return { x: px - worldX * zoom, y: py - worldY * zoom, zoom };
    });
  };

  const nextPoint = () => {
    const rect = viewportRef.current?.getBoundingClientRect();
    const width = rect?.width ?? 800;
    const height = rect?.height ?? 520;
    const step = placementRef.current++;
    const centerX = (width / 2 - view.x) / view.zoom;
    const centerY = (height / 2 - view.y) / view.zoom;
    const offsetX = (step % 4) * 22;
    const offsetY = (Math.floor(step / 4) % 4) * 22;
    const x = centerX - 132 + offsetX;
    const y = centerY - 80 + offsetY;
    if (snapToGrid) {
      return {
        x: Math.round(x / GRID_STEP) * GRID_STEP,
        y: Math.round(y / GRID_STEP) * GRID_STEP,
      };
    }
    return {
      x: Math.round(x),
      y: Math.round(y),
    };
  };

  const handleCanvasPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0 && event.button !== 1) return;
    if (
      event.target instanceof Element &&
      (event.target.closest("[data-board-item]") ||
        event.target.closest("[data-board-controls]"))
    ) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
    };
    setIsPanning(true);
  };

  const handleCanvasPointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    setView((previous) => ({
      ...previous,
      x: pan.originX + (event.clientX - pan.startX),
      y: pan.originY + (event.clientY - pan.startY),
    }));
  };

  const finishCanvasPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!panRef.current || panRef.current.pointerId !== event.pointerId) {
      return;
    }
    panRef.current = null;
    setIsPanning(false);
  };

  const handleAddLink = (event: FormEvent) => {
    event.preventDefault();
    const raw = linkUrl.trim();
    if (!raw) {
      setLinkError("Paste a link first.");
      return;
    }
    setLinkBusy(true);
    setLinkError(null);
    setError(null);
    void (async () => {
      try {
        const { objectId } = await createLinkObject(raw);
        const point = nextPoint();
        await addBoardItem({
          fileId: file._id,
          kind: "object",
          objectId,
          x: point.x,
          y: point.y,
        });
        setLinkUrl("");
        setLinkOpen(false);
      } catch (err) {
        setLinkError(
          err instanceof Error ? err.message : "Could not add this link",
        );
      } finally {
        setLinkBusy(false);
      }
    })();
  };

  const uploadFiles = async (
    files: File[],
    anchor?: { x: number; y: number },
  ) => {
    if (files.length === 0) return;
    setError(null);
    setUploading(files.length);
    let remaining = files.length;
    for (let index = 0; index < files.length; index += 1) {
      const uploadFile = files[index];
      try {
        const objectId = await uploadObject(uploadFile);
        const point = anchor
          ? {
              x: Math.round(anchor.x + index * 26),
              y: Math.round(anchor.y + index * 26),
            }
          : nextPoint();
        await addBoardItem({
          fileId: file._id,
          kind: "object",
          objectId,
          x: point.x,
          y: point.y,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not upload this file",
        );
      }
      remaining -= 1;
      setUploading(remaining);
    }
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    void uploadFiles(files);
  };

  const hasDraggedFiles = (event: ReactDragEvent<HTMLDivElement>) =>
    Array.from(event.dataTransfer.types).includes("Files");

  const handleCanvasDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit || !hasDraggedFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsFileDragOver(true);
  };

  const handleCanvasDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit || !hasDraggedFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleCanvasDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsFileDragOver(false);
    }
  };

  const handleCanvasDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsFileDragOver(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length === 0) return;
    const rect = viewportRef.current?.getBoundingClientRect();
    const worldX = rect
      ? (event.clientX - rect.left - view.x) / view.zoom - 132
      : undefined;
    const worldY = rect
      ? (event.clientY - rect.top - view.y) / view.zoom - 50
      : undefined;
    const anchor =
      worldX !== undefined && worldY !== undefined
        ? {
            x: snapToGrid
              ? Math.round(worldX / GRID_STEP) * GRID_STEP
              : Math.round(worldX),
            y: snapToGrid
              ? Math.round(worldY / GRID_STEP) * GRID_STEP
              : Math.round(worldY),
          }
        : undefined;
    void uploadFiles(files, anchor);
  };

  const handleAddNote = () => {
    if (addingNote) return;
    setAddingNote(true);
    setError(null);
    const point = nextPoint();
    void addBoardItem({
      fileId: file._id,
      kind: "text",
      text: "New note",
      x: point.x,
      y: point.y,
    })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Could not add this note",
        );
      })
      .finally(() => setAddingNote(false));
  };

  const handleMove = async (
    itemId: Id<"boardItems">,
    x: number,
    y: number,
  ) => {
    try {
      await moveBoardItem({ itemId, x, y });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move this card");
    }
  };

  const handleResize = async (
    itemId: Id<"boardItems">,
    width: number,
    height: number,
  ) => {
    try {
      await updateBoardItem({ itemId, width, height });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not resize this card",
      );
    }
  };

  const handleRemove = async (itemId: Id<"boardItems">) => {
    try {
      await removeBoardItem({ itemId });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove this card",
      );
    }
  };

  const handleSaveText = async (itemId: Id<"boardItems">, text: string) => {
    try {
      await updateBoardItem({ itemId, text });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this note");
    }
  };

  return (
    <ItemWorkspace
      file={file}
      access={access}
      themeBackgroundUrl={themeBackgroundUrl}
      inheritedTheme={inheritedTheme}
      kindLabel="Board"
      kindIcon="board"
    >
      <div className="space-y-4">
        {canEdit && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="btn btn-primary gap-2"
                onClick={() => {
                  setLinkOpen((open) => !open);
                  setLinkError(null);
                }}
                disabled={linkBusy}
              >
                <Icon name="link" size={16} />
                Add link
              </Button>
              <Button
                className="btn btn-outline gap-2"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading > 0}
              >
                {uploading > 0 ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  <Icon name="upload" size={16} />
                )}
                {uploading > 0 ? `Uploading ${uploading}…` : "Upload file"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileInput}
              />
              <Button
                className="btn btn-outline gap-2"
                onClick={handleAddNote}
                disabled={addingNote}
              >
                {addingNote ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  <Icon name="text" size={16} />
                )}
                Add note
              </Button>
              <span className="ml-auto hidden text-xs text-base-content/55 lg:inline">
                Drag canvas to pan · Ctrl/⌘ + scroll to zoom · Drop files to
                upload
              </span>
            </div>

            {linkOpen && (
              <form
                onSubmit={handleAddLink}
                className="space-y-2 rounded-2xl border border-base-300/70 bg-base-100 p-3"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon name="link" size={16} />
                  </span>
                  <input
                    type="text"
                    className="input input-bordered input-sm min-w-0 flex-1"
                    placeholder="Paste a link, e.g. https://example.com/article"
                    value={linkUrl}
                    onChange={(event) => setLinkUrl(event.target.value)}
                    disabled={linkBusy}
                    autoFocus
                    aria-label="Link URL"
                  />
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="submit"
                      className="btn btn-primary btn-sm gap-2"
                      disabled={linkBusy || !linkUrl.trim()}
                    >
                      {linkBusy ? (
                        <>
                          <span className="loading loading-spinner loading-xs" />
                          Fetching…
                        </>
                      ) : (
                        "Add link"
                      )}
                    </Button>
                    <Button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setLinkOpen(false);
                        setLinkError(null);
                      }}
                      disabled={linkBusy}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-base-content/55">
                  Spiti fetches the page title, description and image for the
                  preview.
                </p>
                {linkError && (
                  <p role="alert" className="text-xs text-error">
                    {linkError}
                  </p>
                )}
              </form>
            )}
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

        <div
          ref={viewportRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={finishCanvasPan}
          onPointerCancel={finishCanvasPan}
          onDragEnter={handleCanvasDragEnter}
          onDragOver={handleCanvasDragOver}
          onDragLeave={handleCanvasDragLeave}
          onDrop={handleCanvasDrop}
          className={`relative h-[min(72vh,720px)] min-h-[440px] w-full touch-none select-none overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 ${
            isFileDragOver
              ? "border-primary ring-2 ring-primary/30"
              : ""
          } ${isPanning ? "cursor-grabbing" : "cursor-grab"}`}
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in oklab, var(--color-base-content) 15%, transparent) 1px, transparent 1px)",
            backgroundSize: `${24 * view.zoom}px ${24 * view.zoom}px`,
            backgroundPosition: `${view.x}px ${view.y}px`,
          }}
        >
          <div
            className="absolute left-0 top-0"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
              transformOrigin: "0 0",
            }}
          >
            {items?.map((item) => (
              <BoardCard
                key={item._id}
                item={item}
                canEdit={canEdit}
                zoom={view.zoom}
                snapStep={snapToGrid ? GRID_STEP : null}
                onMove={handleMove}
                onResize={handleResize}
                onRemove={handleRemove}
                onSaveText={handleSaveText}
              />
            ))}
          </div>

          {isFileDragOver && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-primary/5 p-6">
              <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primary/60 bg-base-100/95 px-6 py-5 text-center shadow-lg backdrop-blur-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon name="upload" size={20} />
                </span>
                <p className="text-sm font-semibold">Drop files to add them</p>
                <p className="text-xs text-base-content/60">
                  They will be placed where you drop them.
                </p>
              </div>
            </div>
          )}

          {items === undefined && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="loading loading-spinner loading-md text-primary" />
            </div>
          )}

          {items !== undefined && items.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-xs rounded-2xl border border-dashed border-base-300/80 bg-base-100/90 p-5 text-center backdrop-blur-sm">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon name="board" size={20} />
                </span>
                <p className="mt-3 text-sm font-medium">This board is empty</p>
                <p className="mt-1 text-xs leading-relaxed text-base-content/60">
                  {canEdit
                    ? "Add a link, upload a file, or start a note. Cards stay where you place them."
                    : "Nothing has been placed on this board yet."}
                </p>
              </div>
            </div>
          )}

          <div
            data-board-controls
            className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-base-300/70 bg-base-100/95 p-1 shadow-sm backdrop-blur"
          >
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out"
              onClick={() => zoomBy(1 / 1.2)}
              disabled={view.zoom <= MIN_ZOOM}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content disabled:opacity-40"
            >
              <Icon name="minus" size={15} />
            </button>
            <span className="min-w-12 text-center text-xs font-medium tabular-nums text-base-content/65">
              {Math.round(view.zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in"
              onClick={() => zoomBy(1.2)}
              disabled={view.zoom >= MAX_ZOOM}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content disabled:opacity-40"
            >
              <Icon name="plus" size={15} />
            </button>
            <button
              type="button"
              aria-label="Snap cards to the grid"
              aria-pressed={snapToGrid}
              title={
                snapToGrid
                  ? "Snap to grid is on"
                  : "Snap to grid is off"
              }
              onClick={() => setSnapToGrid((value) => !value)}
              className={`ml-0.5 flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                snapToGrid
                  ? "bg-primary/12 text-primary"
                  : "text-base-content/65 hover:bg-base-200 hover:text-base-content"
              }`}
            >
              <Icon name="grid" size={14} />
              Snap
            </button>
            <button
              type="button"
              onClick={() => setView(DEFAULT_VIEW)}
              title="Reset view"
              className="ml-0.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </ItemWorkspace>
  );
}
