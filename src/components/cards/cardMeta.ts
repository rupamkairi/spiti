import type { Doc } from "@/convex/_generated/dataModel";
import type { IconName } from "@/components/ui/Icon";
import {
  classifyLink,
  instagramHandle,
  linkHost,
  mapLocationLabel,
  type LinkKind,
} from "@/lib/links";

export type CardObject = Omit<Doc<"objects">, "url"> & {
  url: string | null | undefined;
};

export function boardObjectLabel(type: string): string {
  if (type.startsWith("link/")) return "Link";
  if (type.startsWith("image/")) return "Photo";
  if (type.startsWith("video/")) return "Video";
  if (type.startsWith("audio/")) return "Audio";
  if (type === "application/pdf") return "PDF";
  if (type.startsWith("text/")) return "Text";
  return "File";
}

export function truncateTitle(value: string, max = 42): string {
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1).trimEnd()}…`;
}

export function linkKindIcon(kind: LinkKind): IconName {
  switch (kind) {
    case "youtube":
    case "vimeo":
      return "play";
    case "instagram":
    case "pinterest":
      return "image";
    case "maps":
      return "pin";
    case "spotify":
    case "soundcloud":
      return "music";
    case "github":
      return "code";
    case "x":
      return "text";
    case "wikipedia":
      return "book";
    case "document":
      return "file";
    default:
      return "link";
  }
}

export function objectCardTitle(
  object: CardObject | undefined,
  max = 42,
): string {
  if (object === undefined) return "Loading…";
  if (!object) return "Unavailable";
  if (object.type.startsWith("link/")) {
    const url = object.url ?? "";
    const kind = classifyLink(url);
    const title = object.metadata?.title?.trim() || object.name.trim();
    if (
      kind === "maps" &&
      (!title || title.toLowerCase() === "google maps" || title === "Maps")
    ) {
      const location = mapLocationLabel(url);
      if (location) return truncateTitle(location, max);
    }
    if (title) return truncateTitle(title, max);
    if (kind === "instagram") {
      const handle = instagramHandle(url);
      if (handle) return truncateTitle(`@${handle} on Instagram`, max);
    }
    return truncateTitle(linkHost(url) || "Link", max);
  }
  return truncateTitle(object.name || boardObjectLabel(object.type), max);
}

export function objectCardIcon(object: CardObject | undefined): IconName {
  const type = object?.type ?? "";
  if (type.startsWith("link/")) {
    return linkKindIcon(classifyLink(object?.url ?? ""));
  }
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "music";
  return "file";
}
