import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import Icon, { type IconName } from "@/components/ui/Icon";
import ObjectCardContent from "@/components/cards/ObjectCardContent";
import {
  objectCardIcon,
  objectCardTitle,
  truncateTitle,
  type CardObject,
} from "@/components/cards/cardMeta";

type BoardCardProps = {
  item: Doc<"boardItems">;
  canEdit: boolean;
  zoom: number;
  snapStep: number | null;
  onMove: (itemId: Id<"boardItems">, x: number, y: number) => Promise<void>;
  onResize: (
    itemId: Id<"boardItems">,
    width: number,
    height: number,
  ) => Promise<void>;
  onRemove: (itemId: Id<"boardItems">) => Promise<void>;
  onSaveText: (itemId: Id<"boardItems">, text: string) => Promise<void>;
};

type DragState = {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
};

type ResizeState = {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originWidth: number;
  originHeight: number;
};

const DEFAULT_CARD_WIDTH = 264;
const MIN_CARD_WIDTH = 160;
const MAX_CARD_WIDTH = 720;
const MIN_CARD_HEIGHT = 100;
const MAX_CARD_HEIGHT = 900;

function clampCardWidth(value: number): number {
  return Math.min(MAX_CARD_WIDTH, Math.max(MIN_CARD_WIDTH, Math.round(value)));
}

function clampCardHeight(value: number): number {
  return Math.min(
    MAX_CARD_HEIGHT,
    Math.max(MIN_CARD_HEIGHT, Math.round(value)),
  );
}

function snapValue(value: number, step: number | null): number {
  if (!step) return Math.round(value);
  return Math.round(value / step) * step;
}

export default function BoardCard({
  item,
  canEdit,
  zoom,
  snapStep,
  onMove,
  onResize,
  onRemove,
  onSaveText,
}: BoardCardProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const [resize, setResize] = useState<ResizeState | null>(null);
  const [liveSize, setLiveSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [savingText, setSavingText] = useState(false);
  const movedRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const objectQuery = useQuery(
    api.functions.object.getObject,
    item.kind === "object" && item.objectId
      ? { objectId: item.objectId }
      : "skip",
  );
  const object: CardObject | undefined = objectQuery;

  const displayX = offset?.x ?? item.x;
  const displayY = offset?.y ?? item.y;
  const displayWidth = liveSize?.width ?? item.width ?? DEFAULT_CARD_WIDTH;
  const displayHeight = liveSize?.height ?? item.height;

  const handleDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canEdit || event.button !== 0) return;
    if (
      event.target instanceof Element &&
      event.target.closest("button,a,input,textarea")
    ) {
      return;
    }
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    movedRef.current = false;
    setDrag({
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: displayX,
      originY: displayY,
    });
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = (event.clientX - drag.startClientX) / zoom;
    const dy = (event.clientY - drag.startClientY) / zoom;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      movedRef.current = true;
    }
    setOffset({
      x: snapValue(drag.originX + dx, snapStep),
      y: snapValue(drag.originY + dy, snapStep),
    });
  };

  const finishDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    commit: boolean,
  ) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const next = offset;
    setDrag(null);
    if (!commit || !next || !movedRef.current) {
      setOffset(null);
      return;
    }
    const roundedX = Math.round(next.x);
    const roundedY = Math.round(next.y);
    if (roundedX === item.x && roundedY === item.y) {
      setOffset(null);
      return;
    }
    void onMove(item._id, roundedX, roundedY).finally(() => setOffset(null));
  };

  const commitText = (value: string) => {
    if (!canEdit || savingText) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    if (trimmed === (item.text ?? "")) return;
    setSavingText(true);
    void onSaveText(item._id, trimmed).finally(() => setSavingText(false));
  };

  const handleRemove = () => {
    if (removing) return;
    setRemoving(true);
    void onRemove(item._id).finally(() => setRemoving(false));
  };

  const handleResizeStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canEdit || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const measuredHeight =
      cardRef.current?.getBoundingClientRect().height ?? 200;
    // getBoundingClientRect includes the canvas zoom, so convert back to world
    // units before using it as the starting size.
    const height = item.height ?? Math.round(measuredHeight / zoom);
    setResize({
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originWidth: item.width ?? DEFAULT_CARD_WIDTH,
      originHeight: height,
    });
    setLiveSize({ width: item.width ?? DEFAULT_CARD_WIDTH, height });
  };

  const handleResizeMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!resize || resize.pointerId !== event.pointerId) return;
    event.stopPropagation();
    const dx = (event.clientX - resize.startClientX) / zoom;
    const dy = (event.clientY - resize.startClientY) / zoom;
    setLiveSize({
      width: clampCardWidth(snapValue(resize.originWidth + dx, snapStep)),
      height: clampCardHeight(snapValue(resize.originHeight + dy, snapStep)),
    });
  };

  const finishResize = (
    event: ReactPointerEvent<HTMLButtonElement>,
    commit: boolean,
  ) => {
    if (!resize || resize.pointerId !== event.pointerId) return;
    event.stopPropagation();
    const next = liveSize;
    const origin = resize;
    setResize(null);
    if (!commit || !next) {
      setLiveSize(null);
      return;
    }
    const nextWidth = clampCardWidth(next.width);
    const nextHeight = clampCardHeight(next.height);
    if (
      nextWidth === (item.width ?? DEFAULT_CARD_WIDTH) &&
      nextHeight === (item.height ?? origin.originHeight)
    ) {
      setLiveSize(null);
      return;
    }
    void onResize(item._id, nextWidth, nextHeight).finally(() =>
      setLiveSize(null),
    );
  };

  const headerLabel = headerTitleFor(item, object);
  const headerIcon = headerIconFor(item, object);

  return (
    <div
      ref={cardRef}
      data-board-item
      style={{
        left: displayX,
        top: displayY,
        zIndex: drag || resize ? 30 : 1,
        width: displayWidth,
        height: displayHeight ?? undefined,
      }}
      className={`absolute flex flex-col overflow-hidden rounded-2xl border border-base-300/80 bg-base-100 shadow-sm transition-shadow ${
        drag || resize ? "shadow-xl" : "hover:shadow-md"
      }`}
    >
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={(event) => finishDrag(event, true)}
        onPointerCancel={(event) => finishDrag(event, false)}
        className={`flex shrink-0 items-center justify-between gap-2 border-b border-base-300/60 bg-base-200/45 px-3 py-2 ${
          canEdit ? "cursor-grab touch-none active:cursor-grabbing" : ""
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-base-content/65">
          <Icon name={headerIcon} size={13} className="shrink-0" />
          <span className="truncate">{headerLabel}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {savingText && (
            <span className="text-[10px] text-base-content/50">Saving…</span>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={removing}
              aria-label="Remove card from board"
              title="Remove from board"
              className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/45 transition-colors hover:bg-error/10 hover:text-error disabled:opacity-50"
            >
              {removing ? (
                <span className="loading loading-spinner loading-[10px]" />
              ) : (
                <Icon name="x" size={13} />
              )}
            </button>
          )}
        </span>
      </div>

      <div
        className={`min-h-0 ${
          displayHeight !== undefined ? "flex-1 overflow-auto" : ""
        }`}
      >
        {item.kind === "text" ? (
          canEdit ? (
            <textarea
              key={item.text ?? ""}
              defaultValue={item.text ?? ""}
              onBlur={(event) => {
                const value = event.currentTarget.value;
                if (!value.trim()) {
                  event.currentTarget.value = item.text ?? "";
                  return;
                }
                commitText(value);
              }}
              rows={4}
              className={`block w-full select-text resize-none border-0 bg-transparent p-3 text-sm leading-relaxed text-base-content outline-none ${
                displayHeight !== undefined ? "h-full" : ""
              }`}
              placeholder="Write a note…"
              aria-label="Board note"
            />
          ) : (
            <p className="whitespace-pre-wrap p-3 text-sm leading-relaxed text-base-content">
              {item.text}
            </p>
          )
        ) : item.objectId ? (
          <ObjectCardContent object={object} variant="board" />
        ) : (
          <div className="p-4 text-sm text-base-content/60">
            This card has no content.
          </div>
        )}
      </div>

      {canEdit && (
        <button
          type="button"
          onPointerDown={handleResizeStart}
          onPointerMove={handleResizeMove}
          onPointerUp={(event) => finishResize(event, true)}
          onPointerCancel={(event) => finishResize(event, false)}
          aria-label="Resize card"
          title="Drag to resize"
          className="absolute bottom-0 right-0 z-10 flex h-6 w-6 cursor-nwse-resize touch-none items-center justify-center rounded-tl-lg text-base-content/35 transition-colors hover:bg-base-200 hover:text-base-content/70"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 13h7V6" />
            <path d="M3.5 10.5 10.5 3.5" />
          </svg>
        </button>
      )}
    </div>
  );
}

function headerTitleFor(
  item: Doc<"boardItems">,
  object: CardObject | undefined,
): string {
  if (item.kind === "text") {
    const firstLine = (item.text ?? "")
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean);
    return firstLine ? truncateTitle(firstLine) : "New note";
  }
  return objectCardTitle(object);
}

function headerIconFor(
  item: Doc<"boardItems">,
  object: CardObject | undefined,
): IconName {
  if (item.kind === "text") return "text";
  return objectCardIcon(object);
}
