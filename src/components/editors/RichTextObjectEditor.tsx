import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Button from "./Buttons";
import { ObjectNode } from "./extensions/ObjectNode";
import { useMutation } from "convex/react";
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
  const generateUploadUrl = useMutation(
    api.functions.object.generateUploadUrl,
  );
  const saveObject = useMutation(api.functions.object.saveObject);
  const attachObjectToFile = useMutation(
    api.functions.file.attachObjectToFile,
  );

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
    <div className="flex flex-col gap-2">
      {props.editable !== false && (
        <div className="flex flex-wrap gap-1 items-center border rounded-md p-1 bg-base-100">
          <Button
            onClick={() => editor.chain().focus().toggleBold().run()}
            active={editor.isActive("bold")}
          >
            Bold
          </Button>
          <Button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            active={editor.isActive("italic")}
          >
            Italic
          </Button>
          <Button
            onClick={() => editor.chain().focus().toggleStrike().run()}
            active={editor.isActive("strike")}
          >
            Strike
          </Button>
          <div className="divider divider-horizontal mx-1"></div>
          <Button onClick={() => void insertObject()} active={false}>
            📷 Object
          </Button>
        </div>
      )}

      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none border rounded-md p-3 min-h-[200px] bg-base-100"
      />

      {props.placeholder && !editor.getText() && (
        <div className="text-base-content/50 text-sm -mt-8 ml-3 pointer-events-none">
          {props.placeholder}
        </div>
      )}
    </div>
  );
}
