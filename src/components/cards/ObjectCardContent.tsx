import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import Icon from "@/components/ui/Icon";
import { objectTypeLabel } from "@/lib/format";
import {
  classifyLink,
  instagramHandle,
  linkHost,
  linkKindLabel,
  mapLocationLabel,
  youtubeThumbnail,
  type LinkKind,
} from "@/lib/links";
import {
  boardObjectLabel,
  linkKindIcon,
  objectCardIcon,
  objectCardTitle,
  type CardObject,
} from "./cardMeta";

export type ObjectCardVariant = "board" | "block";

type ObjectCardContentProps = {
  object: CardObject | undefined;
  variant?: ObjectCardVariant;
};

export default function ObjectCardContent({
  object,
  variant = "board",
}: ObjectCardContentProps) {
  if (object === undefined) {
    return <div className="h-44 animate-pulse bg-base-200/60" />;
  }
  if (!object) {
    return (
      <div className="flex h-32 flex-col items-center justify-center gap-1.5 p-4 text-center text-xs text-base-content/60">
        <Icon name="file" size={20} />
        Object unavailable
      </div>
    );
  }

  const type = object.type;
  const url = object.url;
  const label = boardObjectLabel(type);

  if (type.startsWith("link/")) {
    return <LinkCard object={object} variant={variant} />;
  }

  if (type.startsWith("image/")) {
    return (
      <div>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`block overflow-hidden bg-base-200 ${
              variant === "block" ? "max-h-[460px]" : "aspect-[4/3]"
            }`}
            title="Open image"
          >
            <img
              src={url}
              alt={object.name}
              loading="lazy"
              className={
                variant === "block"
                  ? "block max-h-[460px] w-full object-cover"
                  : "h-full w-full object-cover"
              }
            />
          </a>
        ) : (
          <div
            className={`flex items-center justify-center bg-base-200 text-base-content/50 ${
              variant === "block" ? "h-56" : "aspect-[4/3]"
            }`}
          >
            <Icon name="image" size={28} />
          </div>
        )}
        <p className="truncate px-3 py-2 text-xs text-base-content/65">
          {object.name}
        </p>
      </div>
    );
  }

  if (type.startsWith("video/")) {
    return (
      <div>
        {url ? (
          <video
            controls
            preload="metadata"
            className={`w-full bg-black object-contain ${
              variant === "block" ? "max-h-[460px]" : "h-44"
            }`}
          >
            <source src={url} type={type} />
          </video>
        ) : (
          <div className="flex h-40 items-center justify-center bg-base-200 text-base-content/50">
            <Icon name="file" size={26} />
          </div>
        )}
        <p className="truncate px-3 py-2 text-xs text-base-content/65">
          {object.name}
        </p>
      </div>
    );
  }

  if (type.startsWith("audio/")) {
    return (
      <div className="space-y-2.5 p-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon name={objectCardIcon(object)} size={17} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{object.name}</p>
            <p className="text-[11px] text-base-content/55">{label}</p>
          </div>
        </div>
        {url ? (
          <audio controls preload="metadata" className="w-full">
            <source src={url} type={type} />
          </audio>
        ) : (
          <p className="text-xs text-base-content/55">Audio unavailable</p>
        )}
      </div>
    );
  }

  const fileTypeLabel = objectTypeLabel(type);
  const fileBody = (
    <div className="flex items-center gap-3 p-3">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary/12 text-secondary">
        <Icon name="file" size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {object.name}
        </span>
        <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.1em] text-base-content/50">
          {fileTypeLabel}
        </span>
      </span>
      {url && (
        <Icon
          name="external"
          size={15}
          className="shrink-0 text-base-content/40"
        />
      )}
    </div>
  );

  if (url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="block transition-colors hover:bg-base-200/40"
        title={`Open ${object.name}`}
      >
        {fileBody}
      </a>
    );
  }
  return fileBody;
}

export function ObjectInlineChip({ objectId }: { objectId: Id<"objects"> }) {
  const object = useQuery(api.functions.object.getObject, { objectId });

  if (object === undefined) {
    return (
      <span className="inline-flex h-6 max-w-56 items-center gap-1.5 rounded-full bg-base-200 px-2 align-middle" />
    );
  }
  if (!object) {
    return (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-base-200 px-2 align-middle text-[12px] text-base-content/55">
        <Icon name="file" size={12} />
        Unavailable
      </span>
    );
  }

  const title = objectCardTitle(object, 60);
  const icon = objectCardIcon(object);
  const isImage = object.type.startsWith("image/") && object.url;

  const body = (
    <>
      {isImage ? (
        <img
          src={object.url ?? ""}
          alt=""
          loading="lazy"
          className="h-4 w-4 shrink-0 rounded object-cover"
        />
      ) : (
        <Icon name={icon} size={13} className="shrink-0" />
      )}
      <span className="max-w-[18rem] truncate">{title}</span>
    </>
  );

  const className =
    "inline-flex h-6 max-w-[20rem] select-none items-center gap-1.5 rounded-full border border-base-300/80 bg-base-100 px-2 align-middle text-[12px] font-medium text-base-content/80";

  if (object.url) {
    return (
      <a
        href={object.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`${className} transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary`}
        title={title}
      >
        {body}
      </a>
    );
  }
  return (
    <span className={className} title={title}>
      {body}
    </span>
  );
}

function linkAspectClass(kind: LinkKind): string | null {
  switch (kind) {
    case "instagram":
      return "aspect-[4/5]";
    case "pinterest":
      return "aspect-[2/3]";
    case "youtube":
    case "vimeo":
      return "aspect-video";
    case "maps":
    case "spotify":
    case "soundcloud":
      return "aspect-square";
    default:
      return null;
  }
}

function linkPlaceholderClass(kind: LinkKind): string {
  switch (kind) {
    case "instagram":
      return "bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-white";
    case "pinterest":
      return "bg-gradient-to-br from-rose-600 via-red-500 to-pink-600 text-white";
    case "youtube":
      return "bg-gradient-to-br from-red-500/20 via-base-200 to-base-300 text-red-500";
    case "vimeo":
      return "bg-gradient-to-br from-sky-500/20 via-base-200 to-base-300 text-sky-600";
    case "spotify":
      return "bg-gradient-to-br from-emerald-500/25 via-base-200 to-emerald-900/15 text-emerald-600";
    case "soundcloud":
      return "bg-gradient-to-br from-orange-500/25 via-base-200 to-orange-900/10 text-orange-600";
    default:
      return "bg-gradient-to-br from-primary/15 to-accent/10 text-primary";
  }
}

const MAP_GRID_STYLE = {
  backgroundImage:
    "linear-gradient(color-mix(in oklab, var(--color-base-content) 12%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--color-base-content) 12%, transparent) 1px, transparent 1px)",
  backgroundSize: "22px 22px",
};

function LinkCard({
  object,
  variant,
}: {
  object: CardObject;
  variant: ObjectCardVariant;
}) {
  const url = object.url ?? "";
  const metadata = object.metadata;
  const kind = classifyLink(url);
  const fallbackThumb = kind === "youtube" ? youtubeThumbnail(url) : null;
  const initialImage = metadata?.imageUrl || fallbackThumb || undefined;

  const [imageSrc, setImageSrc] = useState<string | undefined>(initialImage);
  const [imageFailed, setImageFailed] = useState(false);

  const locationLabel = kind === "maps" ? mapLocationLabel(url) : null;
  const rawTitle = metadata?.title?.trim() || object.name?.trim() || "";
  const genericMapTitle =
    kind === "maps" &&
    (!rawTitle ||
      rawTitle.toLowerCase() === "google maps" ||
      rawTitle.toLowerCase() === "maps");
  const title =
    (!genericMapTitle && rawTitle) ||
    locationLabel ||
    (kind === "instagram"
      ? instagramHandle(url)
        ? `@${instagramHandle(url)} on Instagram`
        : "Instagram post"
      : null) ||
    ({
      youtube: "YouTube video",
      maps: "Map location",
      spotify: "Spotify",
      soundcloud: "SoundCloud track",
      vimeo: "Vimeo video",
      github: "GitHub",
      x: "Post on X",
      wikipedia: "Wikipedia article",
      pinterest: "Pinterest pin",
      document: "Document",
      instagram: "Instagram post",
      website: "",
    }[kind] ||
      linkHost(url) ||
      "Link");
  const description = metadata?.description?.trim();
  const siteLabel =
    metadata?.siteName?.trim() ||
    (kind !== "website" ? linkKindLabel(kind) : "") ||
    linkHost(url) ||
    "Link";

  const imageUrl = imageFailed ? undefined : imageSrc;
  const aspectClass = linkAspectClass(kind);
  const isFixedMedia = aspectClass !== null;
  const isCompactKind = kind === "github" || kind === "document";
  const showNativeImage = !isFixedMedia && !isCompactKind && Boolean(imageUrl);
  const showCompact = !isFixedMedia && !showNativeImage;

  const handleImageError = () => {
    if (kind === "youtube" && fallbackThumb && imageSrc !== fallbackThumb) {
      setImageSrc(fallbackThumb);
      return;
    }
    setImageFailed(true);
  };

  const mediaPreview = isFixedMedia ? (
    imageUrl ? (
      <div className={`relative overflow-hidden bg-base-200 ${aspectClass}`}>
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={handleImageError}
          className="h-full w-full object-cover"
        />
        {(kind === "youtube" || kind === "vimeo") && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur-sm">
              <Icon name="play" size={20} />
            </span>
          </span>
        )}
        {kind === "maps" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-2.5 pb-2 pt-7 text-[11px] font-medium text-white">
            <Icon name="pin" size={12} className="shrink-0" />
            <span className="truncate">{locationLabel || siteLabel}</span>
          </div>
        )}
        {(kind === "spotify" || kind === "soundcloud") && (
          <span className="pointer-events-none absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow">
            <Icon name="music" size={16} />
          </span>
        )}
        {kind === "instagram" && (
          <span className="pointer-events-none absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm">
            <Icon name="image" size={13} />
          </span>
        )}
      </div>
    ) : (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${aspectClass} ${
          kind === "maps"
            ? "bg-gradient-to-br from-emerald-500/15 via-base-200 to-sky-500/15 text-emerald-700"
            : linkPlaceholderClass(kind)
        }`}
      >
        {kind === "maps" && (
          <div
            className="absolute inset-0 opacity-50"
            style={MAP_GRID_STYLE}
          />
        )}
        <span className="relative flex flex-col items-center gap-1.5 px-4 text-center">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              kind === "maps"
                ? "bg-error/10 text-error"
                : "bg-base-100/80 text-inherit"
            }`}
          >
            <Icon name={linkKindIcon(kind)} size={20} />
          </span>
          <span className="line-clamp-2 text-xs font-medium">
            {kind === "maps"
              ? locationLabel || siteLabel
              : kind === "instagram"
                ? instagramHandle(url)
                  ? `@${instagramHandle(url)}`
                  : "Instagram"
                : siteLabel}
          </span>
        </span>
      </div>
    )
  ) : null;

  const nativeImagePreview = showNativeImage ? (
    <div className="overflow-hidden bg-base-200">
      <img
        src={imageUrl}
        alt=""
        loading="lazy"
        onError={handleImageError}
        className={`block h-auto w-full ${
          variant === "block" ? "max-h-[460px] object-cover" : ""
        }`}
      />
    </div>
  ) : null;

  const compactPreview = showCompact ? (
    <div className="flex items-center gap-3 px-3 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-base-200 text-base-content/70">
        <Icon name={linkKindIcon(kind)} size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-semibold leading-snug">
          {title}
        </p>
        {description && description.toLowerCase() !== title.toLowerCase() && (
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-base-content/65">
            {description}
          </p>
        )}
      </div>
    </div>
  ) : null;

  const body = (
    <>
      {mediaPreview}
      {nativeImagePreview}
      {compactPreview}
      {showCompact ? (
        <div className="flex items-center gap-1.5 border-t border-base-300/50 px-3 py-2 text-[11px] text-base-content/50">
          <Icon name={linkKindIcon(kind)} size={12} className="shrink-0" />
          <span className="truncate">{siteLabel}</span>
          <Icon name="external" size={12} className="ml-auto shrink-0" />
        </div>
      ) : (
        <div className="space-y-1 px-3 py-2.5">
          <p className="line-clamp-2 text-sm font-semibold leading-snug">
            {title}
          </p>
          {description && description.toLowerCase() !== title.toLowerCase() && (
            <p className="line-clamp-2 text-xs leading-relaxed text-base-content/65">
              {description}
            </p>
          )}
          <div className="flex items-center gap-1.5 pt-1 text-[11px] text-base-content/50">
            <Icon
              name={linkKindIcon(kind)}
              size={12}
              className="shrink-0"
            />
            <span className="truncate">{siteLabel}</span>
            {kind === "maps" && locationLabel && locationLabel !== title && (
              <>
                <span className="shrink-0">·</span>
                <span className="truncate">{locationLabel}</span>
              </>
            )}
            <Icon name="external" size={12} className="ml-auto shrink-0" />
          </div>
        </div>
      )}
    </>
  );

  if (!url) {
    return <div>{body}</div>;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block transition-colors hover:bg-base-200/30"
      title={title}
    >
      {body}
    </a>
  );
}
