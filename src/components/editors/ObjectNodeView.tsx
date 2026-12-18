import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import Icon from "@/components/ui/Icon";
import ObjectCardContent from "@/components/cards/ObjectCardContent";
import type { CardObject } from "@/components/cards/cardMeta";

type ObjectNodeAttrs = {
  objectId: string;
  type?: string;
  caption?: string | null;
};

export function ObjectNodeView({
  node,
  updateAttributes,
  selected,
  editor,
  getPos,
  deleteNode,
}: ReactNodeViewProps) {
  const editable = editor.isEditable;
  const { objectId, type, caption } = node.attrs as ObjectNodeAttrs;

  const objectQuery = useQuery(
    api.functions.object.getObject,
    objectId ? { objectId: objectId as Id<"objects"> } : "skip",
  );
  const object: CardObject | undefined = objectQuery;

  const convertToInline = () => {
    if (!editable) return;
    const pos = getPos();
    if (typeof pos !== "number") return;
    editor
      .chain()
      .focus()
      .insertContentAt(
        { from: pos, to: pos + node.nodeSize },
        {
          type: "objectInline",
          attrs: { objectId, type: type ?? object?.type ?? "", caption },
        },
      )
      .run();
  };

  return (
    <NodeViewWrapper
      className="object-node-wrapper"
      as="div"
      data-selected={selected ? "true" : undefined}
    >
      <div
        contentEditable={false}
        className={`group/object relative overflow-hidden rounded-2xl border bg-base-100 transition-shadow ${
          selected
            ? "border-primary/60 ring-2 ring-primary/25"
            : "border-base-300/80"
        }`}
      >
        {objectId ? (
          <ObjectCardContent object={object} variant="block" />
        ) : (
          <div className="p-4 text-sm text-base-content/60">
            This card has no content.
          </div>
        )}

        {editable && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-0.5 rounded-lg border border-base-300/70 bg-base-100/95 p-0.5 shadow-sm opacity-100 transition-opacity sm:opacity-0 sm:group-hover/object:opacity-100 sm:group-focus-within/object:opacity-100">
            <button
              type="button"
              onClick={convertToInline}
              title="Show as inline"
              aria-label="Show as inline"
              className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content"
            >
              <Icon name="text" size={13} />
            </button>
            <button
              type="button"
              onClick={() => deleteNode()}
              title="Remove"
              aria-label="Remove object"
              className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/45 transition-colors hover:bg-error/10 hover:text-error"
            >
              <Icon name="x" size={13} />
            </button>
          </div>
        )}

        {editable ? (
          <div className="border-t border-base-300/60 bg-base-100 px-3 py-2">
            <input
              type="text"
              value={caption ?? ""}
              onChange={(event) =>
                updateAttributes({ caption: event.target.value || null })
              }
              placeholder="Add a caption…"
              aria-label="Caption"
              className="w-full bg-transparent text-xs text-base-content/75 outline-none placeholder:text-base-content/45"
            />
          </div>
        ) : caption ? (
          <p className="border-t border-base-300/60 px-3 py-2 text-xs text-base-content/65">
            {caption}
          </p>
        ) : null}
      </div>
    </NodeViewWrapper>
  );
}
