import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Icon from "@/components/ui/Icon";
import { useObjectUpload } from "@/components/cards/useObjectUpload";
import { useLinkObject } from "@/components/cards/useLinkObject";
import type { Id } from "@/convex/_generated/dataModel";
import { ObjectNode } from "./extensions/ObjectNode";
import { ObjectInlineNode } from "./extensions/ObjectInlineNode";
import { NoteNode } from "./extensions/NoteNode";

export type RichTextObjectEditorProps = {
  value: string | null;
  onChange: (json: string) => void;
  placeholder?: string;
  fileId?: Id<"files">;
  editable?: boolean;
};

type InsertMode = "block" | "inline";

type InsertNode = {
  type: string;
  attrs: Record<string, string | null>;
};

function objectInsertNode(
  objectId: Id<"objects">,
  type: string,
  mode: InsertMode,
): InsertNode {
  if (mode === "inline") {
    return {
      type: "objectInline",
      attrs: { objectId, type, caption: null },
    };
  }
  return {
    type: "object",
    attrs: { objectId, type, caption: null },
  };
}

export default function RichTextObjectEditor(props: RichTextObjectEditorProps) {
  const uploadObject = useObjectUpload();
  const createLinkObject = useLinkObject();
  const editable = props.editable ?? true;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const [insertMode, setInsertMode] = useState<InsertMode>("block");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const initialJson = (() => {
    try {
      return props.value ? JSON.parse(props.value) : undefined;
    } catch {
      return undefined;
    }
  })();

  const editor = useEditor({
    editable,
    extensions: [
      StarterKit,
      ObjectNode,
      ObjectInlineNode,
      NoteNode,
    ],
    content: initialJson ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    },
    onUpdate: ({ editor: current }) => {
      const json = current.getJSON();
      props.onChange(JSON.stringify(json));
    },
  });

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) return null;
      return {
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        strike: current.isActive("strike"),
        code: current.isActive("code"),
        heading: current.isActive("heading", { level: 1 })
          ? 1
          : current.isActive("heading", { level: 2 })
            ? 2
            : 0,
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        blockquote: current.isActive("blockquote"),
        codeBlock: current.isActive("codeBlock"),
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      };
    },
  });

  if (!editor) return null;

  const insertNodes = (nodes: InsertNode[], atPos?: number) => {
    if (nodes.length === 0) return;
    const chain = editor.chain().focus();
    if (typeof atPos === "number") {
      chain.insertContentAt(atPos, nodes).run();
    } else {
      chain.insertContent(nodes).run();
    }
  };

  const handleFiles = async (files: File[], atPos?: number) => {
    if (!editable || files.length === 0) return;
    setError(null);
    setUploading(files.length);
    const nodes: InsertNode[] = [];
    let remaining = files.length;
    for (const file of files) {
      try {
        const objectId = await uploadObject(file, props.fileId);
        nodes.push(
          objectInsertNode(
            objectId,
            file.type || "application/octet-stream",
            insertMode,
          ),
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : `Could not upload ${file.name}`,
        );
      }
      remaining -= 1;
      setUploading(remaining);
    }
    insertNodes(nodes, atPos);
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    void handleFiles(files);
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
        const { objectId, type } = await createLinkObject(raw, props.fileId);
        insertNodes([objectInsertNode(objectId, type, insertMode)]);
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

  const cycleHeading = () => {
    if (active?.heading === 1) {
      editor.chain().focus().setHeading({ level: 2 }).run();
    } else if (active?.heading === 2) {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().setHeading({ level: 1 }).run();
    }
  };

  const headingLabel =
    active?.heading === 1 ? "H1" : active?.heading === 2 ? "H2" : "Body";

  const hasDraggedFiles = (event: ReactDragEvent) =>
    Array.from(event.dataTransfer.types).includes("Files");

  const handleDragEnterCapture = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!editable || !hasDraggedFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOverCapture = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!editable || !hasDraggedFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeaveCapture = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!editable) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDropCapture = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!editable || !hasDraggedFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length === 0) return;
    const pos = editor.view.posAtCoords({
      left: event.clientX,
      top: event.clientY,
    })?.pos;
    void handleFiles(files, pos);
  };

  return (
    <div
      className="relative flex flex-col"
      onDragEnterCapture={handleDragEnterCapture}
      onDragOverCapture={handleDragOverCapture}
      onDragLeaveCapture={handleDragLeaveCapture}
      onDropCapture={handleDropCapture}
    >
      {editable && (
        <div className="border-b border-base-300/60 bg-base-200/35">
          <div className="flex flex-wrap items-center gap-1 px-3 py-2">
            <ToolbarButton
              label={`Heading: ${headingLabel}`}
              title="Click to cycle Body → H1 → H2 → Body"
              pressed={Boolean(active?.heading)}
              onClick={cycleHeading}
            >
              <span className="min-w-8 text-xs font-semibold">
                {headingLabel}
              </span>
            </ToolbarButton>
            <span className="mx-1 h-4 w-px bg-base-300" aria-hidden="true" />
            <ToolbarButton
              label="Bold"
              title="Bold"
              pressed={Boolean(active?.bold)}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <span className="font-bold">B</span>
            </ToolbarButton>
            <ToolbarButton
              label="Italic"
              title="Italic"
              pressed={Boolean(active?.italic)}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <span className="font-serif italic">I</span>
            </ToolbarButton>
            <ToolbarButton
              label="Strikethrough"
              title="Strikethrough"
              pressed={Boolean(active?.strike)}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <span className="line-through">S</span>
            </ToolbarButton>
            <span className="mx-1 h-4 w-px bg-base-300" aria-hidden="true" />
            <ToolbarButton
              label="Bullet list"
              title="Bullet list"
              pressed={Boolean(active?.bulletList)}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <Icon name="list" size={16} />
            </ToolbarButton>
            <ToolbarButton
              label="Numbered list"
              title="Numbered list"
              pressed={Boolean(active?.orderedList)}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <span className="text-xs font-semibold">1.</span>
            </ToolbarButton>
            <span className="mx-1 h-4 w-px bg-base-300" aria-hidden="true" />
            <ToolbarButton
              label="Undo"
              title="Undo"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!active?.canUndo}
            >
              <Icon name="undo" size={16} />
            </ToolbarButton>
            <ToolbarButton
              label="Redo"
              title="Redo"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!active?.canRedo}
            >
              <Icon name="redo" size={16} />
            </ToolbarButton>
            <span className="mx-1 h-4 w-px bg-base-300" aria-hidden="true" />
            <ToolbarButton
              label="Quote"
              title="Quote"
              pressed={Boolean(active?.blockquote)}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Icon name="quote" size={16} />
            </ToolbarButton>
            <ToolbarButton
              label="Inline code"
              title="Inline code"
              pressed={Boolean(active?.code)}
              onClick={() => editor.chain().focus().toggleCode().run()}
            >
              <Icon name="code" size={16} />
            </ToolbarButton>
            <ToolbarButton
              label="Code block"
              title="Code block"
              pressed={Boolean(active?.codeBlock)}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <span className="text-[11px] font-semibold">{"{ }"}</span>
            </ToolbarButton>
            <ToolbarButton
              label="Horizontal rule"
              title="Horizontal rule"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
            >
              <Icon name="minus" size={16} />
            </ToolbarButton>

            <span className="mx-1 h-4 w-px bg-base-300" aria-hidden="true" />

            <div
              className="flex items-center rounded-lg bg-base-200/80 p-0.5"
              role="group"
              aria-label="Insert as"
            >
              <InsertModeButton
                label="Block"
                title="Insert objects as a block card"
                active={insertMode === "block"}
                onClick={() => setInsertMode("block")}
              />
              <InsertModeButton
                label="Inline"
                title="Insert objects inline with the text"
                active={insertMode === "inline"}
                onClick={() => setInsertMode("inline")}
              />
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading > 0}
              title="Upload files and insert them"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content disabled:opacity-50"
            >
              {uploading > 0 ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Icon name="upload" size={15} />
              )}
              {uploading > 0 ? `Uploading ${uploading}…` : "Upload"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileInput}
            />
            <button
              type="button"
              onClick={() => {
                setLinkOpen((open) => !open);
                setLinkError(null);
              }}
              disabled={linkBusy}
              title="Add a link from its URL"
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                linkOpen
                  ? "bg-primary/12 text-primary"
                  : "text-base-content/65 hover:bg-base-200 hover:text-base-content"
              }`}
            >
              <Icon name="link" size={15} />
              Link
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setNote().run()}
              disabled={insertMode === "inline"}
              title={
                insertMode === "inline"
                  ? "Notes can only be inserted as a block"
                  : "Insert a note"
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Icon name="text" size={15} />
              Note
            </button>
          </div>

          {linkOpen && (
            <form
              onSubmit={handleAddLink}
              className="flex flex-col gap-2 border-t border-base-300/50 px-3 py-2 sm:flex-row sm:items-center"
            >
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
                <button
                  type="submit"
                  disabled={linkBusy || !linkUrl.trim()}
                  className="btn btn-primary btn-sm gap-2"
                >
                  {linkBusy ? (
                    <>
                      <span className="loading loading-spinner loading-xs" />
                      Fetching…
                    </>
                  ) : (
                    "Insert link"
                  )}
                </button>
                <button
                  type="button"
                  disabled={linkBusy}
                  onClick={() => {
                    setLinkOpen(false);
                    setLinkError(null);
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {linkError && (
            <p role="alert" className="px-3 pb-2 text-xs text-error">
              {linkError}
            </p>
          )}
          {error && (
            <p role="alert" className="px-3 pb-2 text-xs text-error">
              {error}
            </p>
          )}
        </div>
      )}

      <div className="relative">
        <EditorContent editor={editor} className="rte-content" />
        {isDragOver && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-primary/5 p-4">
            <div className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-primary/60 bg-base-100/95 px-5 py-4 text-center shadow-lg backdrop-blur-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon name="upload" size={18} />
              </span>
              <p className="text-sm font-semibold">
                Drop files to insert them
              </p>
              <p className="text-xs text-base-content/60">
                They will be inserted where you drop them.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ToolbarButton({
  children,
  label,
  title,
  pressed,
  onClick,
  disabled,
}: {
  children: ReactNode;
  label: string;
  title: string;
  pressed?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium transition-colors disabled:opacity-40 disabled:hover:bg-transparent ${
        pressed
          ? "bg-primary text-primary-content"
          : "text-base-content/65 hover:bg-base-200 hover:text-base-content"
      }`}
    >
      {children}
    </button>
  );
}

function InsertModeButton({
  label,
  title,
  active,
  onClick,
}: {
  label: string;
  title: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={`h-7 rounded-md px-2 text-xs font-medium transition-colors ${
        active
          ? "bg-base-100 text-base-content shadow-sm"
          : "text-base-content/55 hover:text-base-content"
      }`}
    >
      {label}
    </button>
  );
}
