import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { NoteNodeView } from "../NoteNodeView";

export interface NoteNodeOptions {
  HTMLAttributes: Record<string, unknown>;
}

export interface NoteNodeAttributes {
  text?: string;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    note: {
      setNote: (attributes?: NoteNodeAttributes) => ReturnType;
    };
  }
}

export const NoteNode = Node.create<NoteNodeOptions>({
  name: "note",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      text: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-note-text") ?? "",
        renderHTML: (attributes) => {
          if (!attributes.text) return {};
          return {
            "data-note-text": attributes.text,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-note]",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: "note-node",
        "data-note": "",
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(NoteNodeView);
  },

  addCommands() {
    return {
      setNote:
        (attributes?: NoteNodeAttributes) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { text: attributes?.text ?? "" },
          });
        },
    };
  },
});
