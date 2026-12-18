import { useMutation, useQuery } from "convex/react";
import { useNavigate, Link } from "@tanstack/react-router";
import { Fragment, useState, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import AccessDialog from "@/components/access/AccessDialog";
import ContainerThemePicker, {
  type InheritedTheme,
} from "@/components/theme/ContainerThemePicker";
import Button from "@/components/editors/Buttons";
import Icon, { type IconName } from "@/components/ui/Icon";
import EditableTitle from "@/components/ui/EditableTitle";
import VisibilityBadge from "@/components/ui/VisibilityBadge";
import {
  Breadcrumbs,
  CrumbCurrent,
  CrumbSeparator,
} from "@/components/ui/Breadcrumbs";
import { formatDate, useDocumentTitle } from "@/lib/format";

type ItemWorkspaceProps = {
  file: Doc<"files">;
  access: "none" | "view" | "edit" | "owner";
  themeBackgroundUrl: string | null;
  inheritedTheme: InheritedTheme | null;
  kindLabel: string;
  kindIcon: IconName;
  children: ReactNode;
};

/**
 * Shared page frame for boards and albums: breadcrumbs, editable title, theme
 * picker, and the owner-only access/delete footer. Mirrors the rich-text file
 * workspace without tying those item types to the document editor.
 */
export default function ItemWorkspace({
  file,
  access,
  themeBackgroundUrl,
  inheritedTheme,
  kindLabel,
  kindIcon,
  children,
}: ItemWorkspaceProps) {
  const navigate = useNavigate();
  const trail = useQuery(api.functions.folder.getFolderPath, {
    folderId: file.parentId,
  });
  const renameFile = useMutation(api.functions.file.renameFile);
  const deleteFile = useMutation(api.functions.file.deleteFile);
  const [isAccessOpen, setIsAccessOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useDocumentTitle(`${file.name || `Untitled ${kindLabel.toLowerCase()}`}`);

  const canEdit = access === "edit" || access === "owner";
  const isOwner = access === "owner";

  const handleDelete = () => {
    if (!confirm(`Delete “${file.name}”? This cannot be undone.`)) return;
    setError(null);
    void deleteFile({ fileId: file._id })
      .then(() => {
        const location =
          trail && trail.length > 0 ? trail[trail.length - 1] : null;
        if (location?.kind === "room") {
          void navigate({
            to: "/rooms/$roomId",
            params: { roomId: location._id },
          });
        } else if (location) {
          void navigate({
            to: "/folders/$folderId",
            params: { folderId: location._id },
          });
        } else {
          void navigate({ to: "/rooms" });
        }
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : `Could not delete this ${kindLabel.toLowerCase()}.`,
        );
      });
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs>
        <Link to="/rooms" className="transition-colors hover:text-base-content">
          Rooms
        </Link>
        {trail?.map((item) => (
          <Fragment key={item._id}>
            <CrumbSeparator />
            {item.kind === "room" ? (
              <Link
                to="/rooms/$roomId"
                params={{ roomId: item._id }}
                className="transition-colors hover:text-base-content"
              >
                {item.name}
              </Link>
            ) : (
              <Link
                to="/folders/$folderId"
                params={{ folderId: item._id }}
                className="transition-colors hover:text-base-content"
              >
                {item.name}
              </Link>
            )}
          </Fragment>
        ))}
        <CrumbSeparator />
        <CrumbCurrent>
          {file.name || `Untitled ${kindLabel.toLowerCase()}`}
        </CrumbCurrent>
      </Breadcrumbs>

      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-2xl flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Icon name={kindIcon} size={20} />
            </span>
            <EditableTitle
              value={file.name}
              canEdit={canEdit}
              entityLabel={kindLabel.toLowerCase()}
              onRename={async (name) => {
                await renameFile({ fileId: file._id, name });
              }}
            />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-base-200 px-2.5 py-1 text-xs font-medium text-base-content/65">
              <Icon name={kindIcon} size={13} />
              {kindLabel}
            </span>
            <VisibilityBadge visibility={file.visibility} />
            {!canEdit && (
              <span className="rounded-full bg-base-200 px-2.5 py-1 text-xs font-medium text-base-content/65">
                View only
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-base-content/65">
            Updated {formatDate(file.updatedAt ?? file.createdAt)}
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            <ContainerThemePicker
              target={{ kind: "file", id: file._id }}
              theme={file.theme}
              themeCustom={file.themeCustom}
              backgroundUrl={themeBackgroundUrl}
              inheritedTheme={inheritedTheme}
            />
          </div>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
        >
          {error}
        </div>
      )}

      {children}

      {isOwner && (
        <section className="mt-12 border-t border-base-300/70 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold">
                {kindLabel} settings
              </h2>
              <p className="mt-1 max-w-xl text-sm text-base-content/65">
                Control who can open this {kindLabel.toLowerCase()}, or remove
                it for good.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="btn btn-outline gap-2"
                onClick={() => setIsAccessOpen(true)}
              >
                <Icon name="users" size={16} />
                Access
              </Button>
              <Button
                className="btn btn-ghost gap-2 text-error hover:bg-error/10"
                onClick={handleDelete}
              >
                <Icon name="trash" size={16} />
                Delete {kindLabel.toLowerCase()}
              </Button>
            </div>
          </div>
        </section>
      )}

      {isAccessOpen && (
        <AccessDialog
          targetType="file"
          targetId={file._id}
          ownerId={file.ownerId}
          visibility={file.visibility}
          accessGrants={file.accessGrants}
          onClose={() => setIsAccessOpen(false)}
        />
      )}
    </div>
  );
}
