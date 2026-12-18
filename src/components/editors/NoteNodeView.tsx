import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import Icon from "@/components/ui/Icon";

type NoteAttrs = {
  text?: string;
};

export function NoteNodeView({
  node,
  updateAttributes,
  selected,
  editor,
  deleteNode,
}: ReactNodeViewProps) {
  const editable = editor.isEditable;
  const { text = "" } = node.attrs as NoteAttrs;
  const rows = Math.max(3, text.split("\n").length + 1);

  return (
    <NodeViewWrapper
      className="note-node-wrapper"
      as="div"
      data-selected={selected ? "true" : undefined}
    >
      <div
        contentEditable={false}
        className={`group/note relative overflow-hidden rounded-2xl border bg-base-100 transition-shadow ${
          selected
            ? "border-primary/60 ring-2 ring-primary/25"
            : "border-base-300/80"
        }`}
      >
        {editable ? (
          <>
            <textarea
              value={text}
              rows={rows}
              onChange={(event) => updateAttributes({ text: event.target.value })}
              placeholder="Write a note…"
              aria-label="Note"
              className="block w-full select-text resize-none border-0 bg-transparent p-4 text-sm leading-relaxed text-base-content outline-none placeholder:text-base-content/40"
            />
            <button
              type="button"
              onClick={() => deleteNode()}
              aria-label="Remove note"
              title="Remove"
              className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-base-300/70 bg-base-100/95 text-base-content/45 shadow-sm transition-colors hover:bg-error/10 hover:text-error sm:opacity-0 sm:group-hover/note:opacity-100 sm:group-focus-within/note:opacity-100"
            >
              <Icon name="x" size={13} />
            </button>
          </>
        ) : (
          <p className="whitespace-pre-wrap p-4 text-sm leading-relaxed text-base-content">
            {text}
          </p>
        )}
      </div>
    </NodeViewWrapper>
  );
}
