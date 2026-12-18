import type { IconName } from "@/components/ui/Icon";

export type FileKind = "file" | "board" | "album";

export function resolveFileKind(
  kind: string | null | undefined,
): FileKind {
  return kind === "board" || kind === "album" ? kind : "file";
}

export const FILE_KINDS: Array<{
  value: FileKind;
  label: string;
  description: string;
  placeholder: string;
  icon: IconName;
}> = [
  {
    value: "file",
    label: "File",
    description: "A page for writing, with room for objects.",
    placeholder: "e.g. Trip notes",
    icon: "file",
  },
  {
    value: "board",
    label: "Board",
    description: "An infinite canvas for links, files and notes.",
    placeholder: "e.g. Kitchen plans",
    icon: "board",
  },
  {
    value: "album",
    label: "Album",
    description: "A collection of photos, videos and audio.",
    placeholder: "e.g. Summer trip",
    icon: "album",
  },
];

export function fileKindMeta(kind: string | null | undefined): {
  kind: FileKind;
  label: string;
  icon: IconName;
} {
  const resolved = resolveFileKind(kind);
  const entry = FILE_KINDS.find((item) => item.value === resolved)!;
  return { kind: resolved, label: entry.label, icon: entry.icon };
}
