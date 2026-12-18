import { visibilityLabel } from "@/lib/format";
import Icon from "./Icon";

export default function VisibilityBadge({
  visibility,
}: {
  visibility: "public" | "private";
}) {
  const isPublic = visibility === "public";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isPublic
          ? "bg-primary/10 text-primary"
          : "bg-base-200 text-base-content/70"
      }`}
    >
      <Icon name={isPublic ? "globe" : "lock"} size={13} />
      {visibilityLabel(visibility)}
    </span>
  );
}
