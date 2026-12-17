import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  ImagePreview,
  VideoPreview,
  AudioPreview,
  DefaultObjectPreview,
} from "./previews/ObjectPreviews";
import { EmbedPreview } from "./previews/EmbedPreview";
import Icon from "@/components/ui/Icon";
import EmptyState from "@/components/ui/EmptyState";
import { formatDate, objectTypeLabel } from "@/lib/format";

export default function ObjectList() {
  const objects = useQuery(api.functions.object.listObjects);
  const deleteObject = useMutation(api.functions.object.deleteObject);

  if (objects === undefined) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-[248px] rounded-2xl" />
        ))}
      </div>
    );
  }

  if (objects.length === 0) {
    return (
      <EmptyState
        icon="image"
        title="Your objects shelf is empty"
        description="Upload an image or video, or save a link to watch later. Objects can be attached to any file."
      />
    );
  }

  const renderPreview = (object: (typeof objects)[0]) => {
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

  const typeIcon = (type: string) => {
    if (type.startsWith("link/")) return "link" as const;
    if (type.startsWith("image/")) return "image" as const;
    return "file" as const;
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {objects.map((object) => (
        <article
          key={object._id}
          className="group overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 transition-colors hover:border-base-content/20"
        >
          <figure className="relative aspect-[4/3] overflow-hidden bg-base-200">
            {renderPreview(object)}
            <button
              type="button"
              onClick={() => {
                if (
                  confirm(`Delete “${object.name}”? This cannot be undone.`)
                ) {
                  void deleteObject({ objectId: object._id });
                }
              }}
              className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-base-300/70 bg-base-100 text-base-content/65 opacity-100 transition hover:bg-error hover:text-error-content sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
              title="Delete"
              aria-label={`Delete ${object.name}`}
            >
              <Icon name="x" size={14} />
            </button>
          </figure>
          <div className="p-3.5">
            <h3 className="truncate text-sm font-medium" title={object.name}>
              {object.name}
            </h3>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-base-content/65">
              <span className="inline-flex items-center gap-1.5">
                <Icon name={typeIcon(object.type)} size={13} />
                {objectTypeLabel(object.type)}
              </span>
              <time dateTime={object.createdAt}>
                {formatDate(object.createdAt)}
              </time>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
