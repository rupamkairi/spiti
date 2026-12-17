import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  ImagePreview,
  VideoPreview,
  AudioPreview,
  DefaultObjectPreview,
} from "./previews/ObjectPreviews";
import { EmbedPreview } from "./previews/EmbedPreview";

interface ObjectPreviewProps {
  objectId: Id<"objects">;
  caption?: string;
  onCaptionChange?: (caption: string) => void;
  className?: string;
  size?: "small" | "medium" | "large";
  showCaption?: boolean;
}

export function ObjectPreview({
  objectId,
  caption,
  onCaptionChange,
  className = "",
  size = "medium",
  showCaption = true,
}: ObjectPreviewProps) {
  const object = useQuery(api.functions.object.getObject, { objectId });

  if (!object) {
    return (
      <div className={`skeleton ${getSizeClasses(size)} ${className}`}></div>
    );
  }

  const renderPreview = () => {
    if (!object.url) {
      return <DefaultObjectPreview type={object.type} />;
    }

    if (object.type.startsWith("image")) {
      return (
        <ImagePreview url={object.url} name={object.name} type={object.type} />
      );
    }
    if (object.type.startsWith("video")) {
      return (
        <VideoPreview url={object.url} name={object.name} type={object.type} />
      );
    }
    if (object.type.startsWith("audio")) {
      return (
        <AudioPreview url={object.url} name={object.name} type={object.type} />
      );
    }
    if (object.type.startsWith("link/")) {
      return <EmbedPreview url={object.url} type={object.type} />;
    }
    return <DefaultObjectPreview type={object.type} />;
  };

  const sizeClasses = getSizeClasses(size);

  return (
    <div className={`${sizeClasses} ${className}`}>
      <div className="relative h-full w-full overflow-hidden rounded-xl border border-base-300/70 bg-base-200">
        {renderPreview()}
      </div>
      {showCaption && caption && (
        <div className="mt-2 text-sm text-base-content/65">
          {onCaptionChange ? (
            <input
              type="text"
              value={caption}
              onChange={(e) => onCaptionChange(e.target.value)}
              className="input input-sm w-full"
              placeholder="Add a caption…"
            />
          ) : (
            <p className="truncate">{caption}</p>
          )}
        </div>
      )}
    </div>
  );
}

function getSizeClasses(size: ObjectPreviewProps["size"]): string {
  switch (size) {
    case "small":
      return "w-24 h-24";
    case "medium":
      return "w-48 h-48";
    case "large":
      return "w-64 h-64";
    default:
      return "w-48 h-48";
  }
}
