import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ObjectInlineView } from "../ObjectInlineView";

export interface ObjectInlineOptions {
  HTMLAttributes: Record<string, unknown>;
}

export interface ObjectInlineAttributes {
  objectId: string;
  type: string;
  caption?: string | null;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    objectInline: {
      setObjectInline: (attributes: ObjectInlineAttributes) => ReturnType;
    };
  }
}

export const ObjectInlineNode = Node.create<ObjectInlineOptions>({
  name: "objectInline",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      objectId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-object-inline-id"),
        renderHTML: (attributes) => {
          if (!attributes.objectId) {
            return {};
          }
          return {
            "data-object-inline-id": attributes.objectId,
          };
        },
      },
      type: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-object-inline-type"),
        renderHTML: (attributes) => {
          if (!attributes.type) {
            return {};
          }
          return {
            "data-object-inline-type": attributes.type,
          };
        },
      },
      caption: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("data-object-inline-caption"),
        renderHTML: (attributes) => {
          if (!attributes.caption) {
            return {};
          }
          return {
            "data-object-inline-caption": attributes.caption,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span[data-object-inline-id]",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: "object-inline-node",
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ObjectInlineView);
  },

  addCommands() {
    return {
      setObjectInline:
        (attributes: ObjectInlineAttributes) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: attributes,
          });
        },
    };
  },
});
