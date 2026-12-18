import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Fragment, useState } from "react";
import RichTextObjectEditor from "@/components/editors/RichTextObjectEditor";
import { ObjectPreview } from "@/components/objects/ObjectPreview";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "@/components/editors/Buttons";
import AccessDialog from "@/components/access/AccessDialog";
import BoardWorkspace from "@/components/board/BoardWorkspace";
import AlbumWorkspace from "@/components/album/AlbumWorkspace";
import { resolveFileKind } from "@/lib/fileKind";
import ContainerThemePicker, {
  type InheritedTheme,
} from "@/components/theme/ContainerThemePicker";
import { useApplyContainerTheme } from "@/components/theme/ContainerThemeProvider";
import Icon from "@/components/ui/Icon";
import VisibilityBadge from "@/components/ui/VisibilityBadge";
import {
  Breadcrumbs,
  CrumbCurrent,
  CrumbSeparator,
} from "@/components/ui/Breadcrumbs";
import { formatDate, useDocumentTitle } from "@/lib/format";
import { resolveContainerTheme } from "@/lib/containerTheme";

export const Route = createFileRoute("/files/$fileId")({
  component: RouteComponent,
});

function RouteComponent() {
  const fileId = Route.useParams().fileId as Id<"files">;
  const fileData = useQuery(api.functions.file.getFile, { fileId });
  useApplyContainerTheme(
    fileData === undefined
      ? null
      : resolveContainerTheme(
          fileData.effectiveTheme.theme,
          fileData.effectiveTheme.themeCustom,
          fileData.effectiveTheme.backgroundUrl,
        ),
  );

  if (fileData === undefined) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-4 w-48 rounded-md" />
        <div className="skeleton h-10 w-72 rounded-lg" />
        <div className="skeleton h-96 max-w-[820px] rounded-2xl" />
      </div>
    );
  }

  const kind = resolveFileKind(fileData.file.kind);

  if (kind === "board") {
    return (
      <BoardWorkspace
        key={fileId}
        file={fileData.file}
        access={fileData.access}
        themeBackgroundUrl={fileData.themeBackgroundUrl}
        inheritedTheme={fileData.inheritedTheme}
      />
    );
  }

  if (kind === "album") {
    return (
      <AlbumWorkspace
        key={fileId}
        file={fileData.file}
        access={fileData.access}
        themeBackgroundUrl={fileData.themeBackgroundUrl}
        inheritedTheme={fileData.inheritedTheme}
      />
    );
  }

  return (
    <FileForm
      key={fileId}
      file={fileData.file}
      content={fileData.content}
      objectIds={fileData.objects.map((object) => object._id)}
      access={fileData.access}
      parentId={fileData.file.parentId}
      themeBackgroundUrl={fileData.themeBackgroundUrl}
      inheritedTheme={fileData.inheritedTheme}
    />
  );
}

type AccessGrant = {
  userId: Id<"users">;
  level: "view" | "edit";
};

type FileFormProps = {
  file: {
    _id: Id<"files">;
    name: string;
    ownerId: Id<"users">;
    parentId: Id<"folders">;
    visibility: "public" | "private";
    accessGrants: AccessGrant[];
    theme?: string;
    themeCustom?: {
      base: string;
      accent: string;
      backgroundStorageId?: Id<"_storage">;
    };
    createdAt: string;
    updatedAt: string | null;
  };
  themeBackgroundUrl: string | null;
  inheritedTheme: InheritedTheme | null;
  content: {
    text: string;
    content: string;
    photos: string[];
    videos: string[];
    objectIds?: Id<"objects">[];
  } | null;
  objectIds: Id<"objects">[];
  access: "none" | "view" | "edit" | "owner";
  parentId: Id<"folders">;
};

type SaveState = "idle" | "saving" | "saved";

function FileForm(props: FileFormProps) {
  const navigate = useNavigate();
  const editFile = useMutation(api.functions.file.editFile);
  const deleteFile = useMutation(api.functions.file.deleteFile);
  const trail = useQuery(api.functions.folder.getFolderPath, {
    folderId: props.parentId,
  });

  const [name, setName] = useState(props.file.name);
  const [text, setText] = useState(props.content?.text ?? "");
  const [contentJson, setContentJson] = useState<string>(
    props.content?.content ?? "",
  );
  const [isAccessOpen, setIsAccessOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useDocumentTitle(name || "File");

  const canEdit = props.access === "edit" || props.access === "owner";
  const isOwner = props.access === "owner";
  const showSummary = canEdit || text.trim().length > 0;

  const markEdited = () => {
    setSaveState("idle");
    setErrorMessage(null);
  };

  const handleSave = () => {
    setSaveState("saving");
    setErrorMessage(null);

    void (async () => {
      try {
        await editFile({
          fileId: props.file._id,
          name,
          content: {
            text,
            content:
              contentJson ||
              JSON.stringify({
                type: "doc",
                content: [{ type: "paragraph" }],
              }),
            photos: props.content?.photos ?? [],
            videos: props.content?.videos ?? [],
            objectIds: props.content?.objectIds ?? [],
          },
        });
        setSaveState("saved");
      } catch (err) {
        setSaveState("idle");
        setErrorMessage(
          err instanceof Error ? err.message : "Could not save this file.",
        );
      }
    })();
  };

  const handleDelete = () => {
    if (!confirm(`Delete “${props.file.name}”? This cannot be undone.`)) return;
    setErrorMessage(null);
    void deleteFile({ fileId: props.file._id })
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
        setErrorMessage(
          err instanceof Error ? err.message : "Could not delete this file.",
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
        <CrumbCurrent>{name || "Untitled file"}</CrumbCurrent>
      </Breadcrumbs>

      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1">
          {canEdit ? (
            <input
              className="title-input"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                markEdited();
              }}
              aria-label="File name"
              placeholder="Untitled file"
              disabled={saveState === "saving"}
            />
          ) : (
            <h1 className="break-words font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
              {props.file.name}
            </h1>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-base-content/65">
            <VisibilityBadge visibility={props.file.visibility} />
            {!canEdit && (
              <span className="rounded-full bg-base-200 px-2.5 py-1 text-xs font-medium text-base-content/65">
                View only
              </span>
            )}
            <span>
              Updated {formatDate(props.file.updatedAt ?? props.file.createdAt)}
            </span>
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            <ContainerThemePicker
              target={{ kind: "file", id: props.file._id }}
              theme={props.file.theme}
              themeCustom={props.file.themeCustom}
              backgroundUrl={props.themeBackgroundUrl}
              inheritedTheme={props.inheritedTheme}
            />
            {saveState === "saved" && (
              <span className="inline-flex items-center gap-1.5 text-sm text-primary">
                <Icon name="check" size={15} />
                Saved
              </span>
            )}
            <Button
              className="btn btn-primary gap-2"
              onClick={handleSave}
              disabled={saveState === "saving" || !name.trim()}
            >
              {saveState === "saving" ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                <Icon name="check" size={16} />
              )}
              {saveState === "saving" ? "Saving…" : "Save"}
            </Button>
          </div>
        )}
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
        >
          {errorMessage}
        </div>
      )}

      <div className="max-w-[820px] space-y-5">
        <div className="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100">
          <RichTextObjectEditor
            value={contentJson}
            onChange={(json) => {
              setContentJson(json);
              markEdited();
            }}
            fileId={props.file._id}
            editable={canEdit}
          />
        </div>

        {props.objectIds.length > 0 && (
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Attached objects
              </h2>
              <p className="mt-0.5 text-sm text-base-content/65">
                Media collected with this file.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {props.objectIds.map((objectId) => (
                <ObjectPreview
                  key={objectId}
                  objectId={objectId}
                  size="medium"
                  showCaption={false}
                />
              ))}
            </div>
          </section>
        )}

        {showSummary && (
          <details className="group overflow-hidden rounded-2xl border border-base-300/70 bg-base-100">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-base-200/40 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block text-sm font-medium">
                  Plain-text summary
                </span>
                <span className="mt-0.5 block text-xs text-base-content/65">
                  A short text version, used for previews and quick reading.
                </span>
              </span>
              <Icon
                name="chevronDown"
                size={17}
                className="shrink-0 text-base-content/65 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="border-t border-base-300/60 p-4">
              {canEdit ? (
                <textarea
                  value={text}
                  className="textarea min-h-28 w-full leading-relaxed"
                  placeholder="Write a short plain-text version…"
                  aria-label="Plain-text summary"
                  onChange={(e) => {
                    setText(e.target.value);
                    markEdited();
                  }}
                />
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-base-content/75">
                  {text}
                </p>
              )}
            </div>
          </details>
        )}
      </div>

      {isOwner && (
        <section className="mt-12 border-t border-base-300/70 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold">
                File settings
              </h2>
              <p className="mt-1 max-w-xl text-sm text-base-content/65">
                Control who can open this file, or remove it for good.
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
                Delete file
              </Button>
            </div>
          </div>
        </section>
      )}

      {isAccessOpen && (
        <AccessDialog
          targetType="file"
          targetId={props.file._id}
          ownerId={props.file.ownerId}
          visibility={props.file.visibility}
          accessGrants={props.file.accessGrants}
          onClose={() => setIsAccessOpen(false)}
        />
      )}
    </div>
  );
}
