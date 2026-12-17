import { EditorContent, useEditor } from "@tiptap/react";
import { useMutation } from "convex/react";
import type { ReactNode } from "react";
import StarterKit from "@tiptap/starter-kit";
import Icon from "@/components/ui/Icon";
import { ObjectNode } from "./extensions/ObjectNode";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export type RichTextObjectEditorProps = {
  value: string | null;
  onChange: (json: string) => void;
  placeholder?: string;
  fileId?: Id<"files">;
  editable?: boolean;
};

export default function RichTextObjectEditor(props: RichTextObjectEditorProps) {
  const generateUploadUrl = useMutation(api.functions.object.generateUploadUrl);
  const saveObject = useMutation(api.functions.object.saveObject);
  const attachObjectToFile = useMutation(api.functions.file.attachObjectToFile);

  const initialJson = (() => {
    try {
      return props.value ? JSON.parse(props.value) : undefined;
    } catch {
      return undefined;
    }
  })();

  const handleObjectUpload = async (uploadFile: File): Promise<string> => {
    const uploadUrl = await generateUploadUrl({});
    const result = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": uploadFile.type },
      body: uploadFile,
    });
    const { storageId } = (await result.json()) as { storageId: string };

    const objectId = await saveObject({
      storageId: storageId as never,
      name: uploadFile.name,
      type: uploadFile.type,
    });

    if (props.fileId) {
      await attachObjectToFile({
        fileId: props.fileId,
        objectId,
      });
    }

    return objectId;
  };

  const handleObjectSelect = async (): Promise<string> => {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*,video/*,audio/*";
      input.onchange = async (e) => {
        const uploadFile = (e.target as HTMLInputElement).files?.[0];
        if (uploadFile) {
          const objectId = await handleObjectUpload(uploadFile);
          resolve(objectId);
        }
      };
      input.click();
    });
  };

  const editor = useEditor({
    editable: props.editable ?? true,
    extensions: [
      StarterKit,
      ObjectNode.configure({
        onObjectUpload: handleObjectUpload,
        onObjectSelect: handleObjectSelect,
      }),
    ],
    content: initialJson ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      props.onChange(JSON.stringify(json));
    },
  });

  if (!editor) return null;

  const insertObject = async () => {
    try {
      const objectId = await handleObjectSelect();
      editor
        .chain()
        .focus()
        .setObject({
          objectId,
          type: "image",
          caption: "",
        })
        .run();
    } catch (error) {
      console.error("Failed to insert object:", error);
    }
  };

  return (
    <div className="flex flex-col">
      {props.editable !== false && (
        <div className="flex flex-wrap items-center gap-1 border-b border-base-300/60 bg-base-200/35 px-3 py-2">
          <ToolbarButton
            label="Bold"
            title="Bold"
            pressed={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <span className="font-bold">B</span>
          </ToolbarButton>
          <ToolbarButton
            label="Italic"
            title="Italic"
            pressed={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <span className="font-serif italic">I</span>
          </ToolbarButton>
          <ToolbarButton
            label="Strikethrough"
            title="Strikethrough"
            pressed={editor.isActive("strike")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <span className="line-through">S</span>
          </ToolbarButton>
          <span className="mx-1 h-4 w-px bg-base-300" aria-hidden="true" />
          <button
            type="button"
            onClick={() => void insertObject()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content"
          >
            <Icon name="image" size={15} />
            Insert object
          </button>
        </div>
      )}

      <EditorContent editor={editor} className="rte-content" />
    </div>
  );
}

function ToolbarButton({
  children,
  label,
  title,
  pressed,
  onClick,
}: {
  children: ReactNode;
  label: string;
  title: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
        pressed
          ? "bg-primary text-primary-content"
          : "text-base-content/65 hover:bg-base-200 hover:text-base-content"
      }`}
    >
      {children}
    </button>
  );
}
