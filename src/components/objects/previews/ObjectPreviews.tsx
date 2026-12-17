import Icon from "@/components/ui/Icon";
import { objectTypeLabel } from "@/lib/format";

interface ObjectPreviewProps {
  url: string;
  name: string;
  type: string;
}

export function ImagePreview({ url, name }: ObjectPreviewProps) {
  return (
    <img
      src={url}
      alt={name}
      className="h-full w-full object-cover"
      loading="lazy"
    />
  );
}

export function VideoPreview({ url }: ObjectPreviewProps) {
  return (
    <video controls className="h-full w-full object-cover">
      <source src={url} type="video/mp4" />
      Your browser does not support the video tag.
    </video>
  );
}

export function AudioPreview({ url }: ObjectPreviewProps) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-base-200 p-4">
      <audio controls className="w-full">
        <source src={url} />
        Your browser does not support the audio element.
      </audio>
    </div>
  );
}

export function DefaultObjectPreview({ type }: { type: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-base-200/60 text-base-content/65">
      <Icon name={type.startsWith("link/") ? "link" : "file"} size={28} />
      <span className="text-xs font-medium text-base-content/65">
        {objectTypeLabel(type)}
      </span>
    </div>
  );
}
