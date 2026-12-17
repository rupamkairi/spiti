import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ObjectNodeView } from "../ObjectNodeView";

export interface ObjectOptions {
  inline: boolean;
  HTMLAttributes: Record<string, any>;
  onObjectUpload?: (file: File) => Promise<string>;
  onObjectSelect?: () => Promise<string>;
}

export interface ObjectAttributes {
  objectId: string;
  type: string;
  caption?: string;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    object: {
      setObject: (attributes: ObjectAttributes) => ReturnType;
      unsetObject: () => ReturnType;
    };
  }
}

export const ObjectNode = Node.create<ObjectOptions>({
  name: "object",
  group: "block",
  content: "inline*",
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return {
      inline: false,
      HTMLAttributes: {},
      onObjectUpload: undefined,
      onObjectSelect: undefined,
    };
  },

  addAttributes() {
    return {
      objectId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-object-id"),
        renderHTML: (attributes) => {
          if (!attributes.objectId) {
            return {};
          }
          return {
            "data-object-id": attributes.objectId,
          };
        },
      },
      type: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-object-type"),
        renderHTML: (attributes) => {
          if (!attributes.type) {
            return {};
          }
          return {
            "data-object-type": attributes.type,
          };
        },
      },
      caption: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-object-caption"),
        renderHTML: (attributes) => {
          if (!attributes.caption) {
            return {};
          }
          return {
            "data-object-caption": attributes.caption,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-object-id]",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: "object-node",
      }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ObjectNodeView);
  },

  addCommands() {
    return {
      setObject:
        (attributes: ObjectAttributes) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: attributes,
          });
        },
      unsetObject:
        () =>
        ({ commands }) => {
          return commands.deleteSelection();
        },
    };
  },

  addProseMirrorPlugins() {
    return [];
  },
});
