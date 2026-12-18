import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import type { Id } from "@/convex/_generated/dataModel";
import Icon from "@/components/ui/Icon";
import { ObjectInlineChip } from "@/components/cards/ObjectCardContent";

type ObjectInlineAttrs = {
  objectId: string;
  type?: string;
};

export function ObjectInlineView({
  node,
  selected,
  editor,
  deleteNode,
}: ReactNodeViewProps) {
  const editable = editor.isEditable;
  const { objectId } = node.attrs as ObjectInlineAttrs;

  return (
    <NodeViewWrapper
      as="span"
      className={`object-inline-wrapper relative inline align-middle ${
        selected ? "rounded-full ring-2 ring-primary/35" : ""
      }`}
      data-selected={selected ? "true" : undefined}
    >
      <span contentEditable={false} className="inline-flex items-center gap-0.5">
        {objectId ? (
          <ObjectInlineChip objectId={objectId as Id<"objects">} />
        ) : (
          <span className="inline-flex h-6 items-center rounded-full bg-base-200 px-2 text-[12px] text-base-content/55">
            Unavailable
          </span>
        )}
        {editable && (
          <button
            type="button"
            onClick={() => deleteNode()}
            aria-label="Remove inline object"
            title="Remove"
            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-base-200 text-base-content/55 transition-colors hover:bg-error/15 hover:text-error"
          >
            <Icon name="x" size={10} />
          </button>
        )}
      </span>
    </NodeViewWrapper>
  );
}
