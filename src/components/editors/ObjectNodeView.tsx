import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { ObjectPreview } from "../objects/ObjectPreview";
import { Id } from "@/convex/_generated/dataModel";

export function ObjectNodeView({
  node,
  updateAttributes,
  selected,
}: ReactNodeViewProps) {
  const { objectId, caption } = node.attrs as {
    objectId: string;
    caption?: string;
  };

  const object = useQuery(api.functions.object.getObject, {
    objectId: objectId as Id<"objects">,
  });

  if (!object) {
    return (
      <NodeViewWrapper className="object-node-wrapper">
        <div className="skeleton w-full h-48 rounded-lg"></div>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper className="object-node-wrapper">
      <div className={`relative ${selected ? "ring-2 ring-primary" : ""}`}>
        <ObjectPreview
          objectId={objectId as Id<"objects">}
          caption={caption}
          onCaptionChange={(newCaption) =>
            updateAttributes({ caption: newCaption })
          }
          size="large"
          showCaption={true}
        />
      </div>
    </NodeViewWrapper>
  );
}
