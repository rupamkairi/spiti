import type { Doc, Id } from "@/convex/_generated/dataModel";
import ActionMenu from "@/components/ui/ActionMenu";
import Icon from "@/components/ui/Icon";
import Button from "@/components/editors/Buttons";
import ContainerThemePicker, {
  type InheritedTheme,
} from "@/components/theme/ContainerThemePicker";

type ContainerActionsProps = {
  folderId: Id<"folders">;
  theme: string | undefined;
  themeCustom: Doc<"folders">["themeCustom"];
  backgroundUrl: string | null | undefined;
  inheritedTheme: InheritedTheme | null;
  kind: "room" | "folder";
  access: "owner" | "edit" | "view";
  canDelete: boolean;
  onOpenAccess: () => void;
  onDelete: () => void;
  onNew: (kind: "room" | "folder" | "file") => void;
};

/**
 * Header controls shared by room and folder pages. Keeping them at the top
 * means access, theme and creation stay in reach no matter how many children
 * the container holds.
 */
export default function ContainerActions({
  folderId,
  theme,
  themeCustom,
  backgroundUrl,
  inheritedTheme,
  kind,
  access,
  canDelete,
  onOpenAccess,
  onDelete,
  onNew,
}: ContainerActionsProps) {
  const canCreate = access === "owner" || access === "edit";
  const isOwner = access === "owner";
  const kindLabel = kind === "room" ? "room" : "folder";

  if (!canCreate && !isOwner) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canCreate && (
        <ContainerThemePicker
          target={{ kind, id: folderId }}
          theme={theme}
          themeCustom={themeCustom}
          backgroundUrl={backgroundUrl}
          inheritedTheme={inheritedTheme}
        />
      )}

      {isOwner && (
        <Button
          className="btn btn-outline gap-2"
          onClick={onOpenAccess}
          aria-label="Manage access"
        >
          <Icon name="users" size={16} />
          <span className="hidden sm:inline">Access</span>
        </Button>
      )}

      {isOwner && canDelete && (
        <Button
          className="btn btn-ghost btn-square text-error hover:bg-error/10"
          onClick={onDelete}
          aria-label={`Delete ${kindLabel}`}
          title={`Delete ${kindLabel}`}
        >
          <Icon name="trash" size={17} />
        </Button>
      )}

      {canCreate && (
        <ActionMenu
          label="New"
          items={[
            {
              label: "Room",
              description: "Create a room inside here, with its own page",
              icon: "door",
              onSelect: () => onNew("room"),
            },
            {
              label: "Folder",
              description: "Group related files and folders together",
              icon: "folder",
              onSelect: () => onNew("folder"),
            },
            {
              label: "File",
              description: "Write a page, or add a board or album",
              icon: "file",
              onSelect: () => onNew("file"),
            },
          ]}
        />
      )}
    </div>
  );
}
