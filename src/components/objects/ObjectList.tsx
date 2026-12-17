import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  ImagePreview,
  VideoPreview,
  AudioPreview,
  DefaultObjectPreview,
} from "./previews/ObjectPreviews";
import { EmbedPreview } from "./previews/EmbedPreview";

export default function ObjectList() {
  const objects = useQuery(api.functions.object.listObjects);
  const deleteObject = useMutation(api.functions.object.deleteObject);

  if (objects === undefined) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (objects.length === 0) {
    return (
      <div className="text-center text-base-content/60 py-8">
        No objects found. Upload some files or add links to get started!
      </div>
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

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {objects.map((object) => (
        <div
          key={object._id}
          className="card bg-base-100 shadow-sm hover:shadow-md transition-shadow"
        >
          <figure className="aspect-square bg-base-200 overflow-hidden relative group">
            {renderPreview(object)}
            <button
              onClick={() => {
                if (confirm("Are you sure you want to delete this object?")) {
                  void deleteObject({ objectId: object._id });
                }
              }}
              className="btn btn-circle btn-error btn-xs absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10"
              title="Delete"
            >
              ✕
            </button>
          </figure>
          <div className="card-body p-4">
            <h3
              className="card-title text-sm truncate block"
              title={object.name}
            >
              {object.name}
            </h3>
            <div className="flex justify-between items-center mt-1">
              <span className="text-xs text-base-content/60 uppercase font-bold">
                {object.type.includes("/")
                  ? object.type.split("/")[1]
                  : object.type}
              </span>
              <div className="text-xs text-base-content/60">
                {new Date(object.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
