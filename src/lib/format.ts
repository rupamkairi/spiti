import { useEffect } from "react";

export function formatDate(iso: string | undefined | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function objectTypeLabel(type: string): string {
  if (type.startsWith("link/")) {
    const kind = type.slice("link/".length);
    if (kind === "other") return "Link";
    return kind.charAt(0).toUpperCase() + kind.slice(1);
  }
  if (type.startsWith("image/")) return "Image";
  if (type.startsWith("video/")) return "Video";
  if (type.startsWith("audio/")) return "Audio";
  return type.split("/")[0]?.toUpperCase() || "Object";
}

export function initialOf(value: string | undefined | null): string {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

export function roleLabel(role: "owner" | "member" | undefined): string {
  return role === "owner" ? "House Owner" : "Family Member";
}

export function visibilityLabel(
  visibility: "public" | "private" | undefined,
): string {
  return visibility === "public" ? "House" : "Private";
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · Spiti` : "Spiti";
    return () => {
      document.title = previous;
    };
  }, [title]);
}
