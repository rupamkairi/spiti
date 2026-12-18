import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "../editors/Buttons";
import Icon, { type IconName } from "../ui/Icon";
import { FILE_KINDS, type FileKind } from "@/lib/fileKind";

type Visibility = "public" | "private";
type NodeKind = "room" | "folder" | FileKind;
type CreateOptionKind = "folder" | FileKind;

export type CreateParentContext = {
  name: string;
  kind: "room" | "folder";
  isHall: boolean;
  visibility: Visibility;
};

interface CreateNodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  parentId: Id<"folders"> | null;
  parent?: CreateParentContext | null;
  initialKind?: "folder" | "file" | "board" | "album" | "room";
}

const FOLDER_DESCRIPTION = "Group related files and folders together.";
const ROOM_DESCRIPTION =
  "A space inside here, with its own page and contents.";

function initialCreateOption(
  initialKind: CreateNodeModalProps["initialKind"],
): CreateOptionKind {
  if (
    initialKind === "file" ||
    initialKind === "board" ||
    initialKind === "album"
  ) {
    return initialKind;
  }
  return "folder";
}

export default function CreateNodeModal(props: CreateNodeModalProps) {
  if (!props.isOpen) return null;
  return <CreateNodeModalContent {...props} />;
}

function CreateNodeModalContent({
  onClose,
  parentId,
  parent = null,
  initialKind,
}: CreateNodeModalProps) {
  const createRoom = useMutation(api.functions.folder.createRoom);
  const createFolder = useMutation(api.functions.folder.createFolder);
  const createFile = useMutation(api.functions.file.createFile);

  const isRoot = parentId === null;
  const defaultVisibility: Visibility = parent
    ? parent.kind === "room"
      ? parent.isHall
        ? "public"
        : "private"
      : parent.visibility
    : "public";

  const [kind, setKind] = useState<CreateOptionKind>(
    initialCreateOption(initialKind),
  );
  const [asRoom, setAsRoom] = useState(initialKind === "room");
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState<Visibility>(defaultVisibility);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveKind: NodeKind = isRoot
    ? "room"
    : kind === "folder"
      ? asRoom
        ? "room"
        : "folder"
      : kind;

  const selectedItemKind =
    kind === "folder" ? null : FILE_KINDS.find((item) => item.value === kind);

  const title =
    effectiveKind === "room"
      ? "New room"
      : effectiveKind === "folder"
        ? "New folder"
        : `New ${effectiveKind}`;
  const submitLabel =
    effectiveKind === "room"
      ? "Create room"
      : effectiveKind === "folder"
        ? "Create folder"
        : `Create ${effectiveKind}`;
  const namePlaceholder = isRoot
    ? "e.g. Study"
    : effectiveKind === "room"
      ? "e.g. Study"
      : effectiveKind === "folder"
        ? asRoom
          ? "e.g. Study"
          : "e.g. Photos"
        : (selectedItemKind?.placeholder ?? "e.g. Trip notes");

  const defaultNote = parent
    ? parent.kind === "room"
      ? parent.isHall
        ? "Hall is open to the house, so new items here start as House."
        : `New items in ${parent.name} start as Private.`
      : `Inherits ${parent.name}'s current visibility by default.`
    : "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setIsLoading(true);
    setError(null);

    void (async () => {
      try {
        if (isRoot) {
          await createRoom({ name: trimmedName });
        } else if (parentId !== null) {
          if (effectiveKind === "file" || effectiveKind === "board" || effectiveKind === "album") {
            await createFile({
              name: trimmedName,
              parentId,
              visibility,
              kind: effectiveKind,
            });
          } else {
            await createFolder({
              name: trimmedName,
              parentId,
              visibility,
              kind: effectiveKind === "room" ? "room" : "folder",
            });
          }
        }
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create");
      } finally {
        setIsLoading(false);
      }
    })();
  };

  return (
    <dialog className="modal modal-open">
      <div className="modal-box w-11/12 max-w-lg overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 p-0 shadow-xl">
        <div className="border-b border-base-300/60 px-6 py-5">
          <h3 className="font-display text-xl font-semibold tracking-[-0.02em]">
            {title}
          </h3>
          <p className="mt-1 text-sm text-base-content/65">
            {isRoot
              ? "Rooms are shared with everyone in the house."
              : `In ${parent?.name ?? "this folder"}`}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-5 px-6 py-5">
            {!isRoot && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  What are you creating?
                </legend>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <OptionCard
                    name="node-category"
                    value="folder"
                    checked={kind === "folder"}
                    onChange={() => setKind("folder")}
                    icon={asRoom ? "door" : "folder"}
                    label={asRoom ? "Room" : "Folder"}
                    description={
                      asRoom ? ROOM_DESCRIPTION : FOLDER_DESCRIPTION
                    }
                    disabled={isLoading}
                  />
                  <OptionCard
                    name="node-category"
                    value="file"
                    checked={kind !== "folder"}
                    onChange={() => {
                      if (kind === "folder") setKind("file");
                    }}
                    icon="file"
                    label="File"
                    description="A document, board, or album."
                    disabled={isLoading}
                  />
                </div>

                {kind !== "folder" && (
                  <div className="mt-4">
                    <legend className="mb-2 text-sm font-medium">
                      File type
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {FILE_KINDS.map((option) => (
                        <OptionCard
                          key={option.value}
                          name="node-kind"
                          value={option.value}
                          checked={kind === option.value}
                          onChange={() => setKind(option.value)}
                          icon={option.icon}
                          label={option.label}
                          description={option.description}
                          disabled={isLoading}
                          compact
                        />
                      ))}
                    </div>
                  </div>
                )}

                {kind === "folder" && (
                  <label className="mt-3 flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-base-300/80 p-3.5 transition-colors hover:border-base-content/25 hover:bg-base-200/40">
                    <span className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          asRoom
                            ? "bg-primary/12 text-primary"
                            : "bg-base-200 text-base-content/65"
                        }`}
                      >
                        <Icon name="door" size={18} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          Create as a room
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-base-content/65">
                          Gives it its own room page and a Room badge alongside
                          folders, files, boards and albums.
                        </span>
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      className="toggle toggle-primary mt-1 shrink-0"
                      checked={asRoom}
                      onChange={(event) => setAsRoom(event.target.checked)}
                      disabled={isLoading}
                      aria-label="Create as a room"
                    />
                  </label>
                )}
              </fieldset>
            )}

            <div>
              <label
                className="mb-1.5 block text-sm font-medium"
                htmlFor="create-node-name"
              >
                Name
              </label>
              <input
                id="create-node-name"
                type="text"
                placeholder={namePlaceholder}
                className="input w-full"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
                disabled={isLoading}
              />
            </div>

            {isRoot ? (
              <div className="rounded-xl border border-base-300/70 bg-base-200/40 p-3.5 text-sm leading-relaxed text-base-content/65">
                Everyone in the house can see a room. Anything you add inside a
                new room starts Private.
              </div>
            ) : (
              <fieldset>
                <legend className="text-sm font-medium">Visibility</legend>
                <p className="mb-2 mt-0.5 text-xs text-base-content/65">
                  {defaultNote}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      {
                        value: "public",
                        label: "House",
                        description:
                          "Anyone in the house can view and edit it.",
                        icon: "globe" as const,
                      },
                      {
                        value: "private",
                        label: "Private",
                        description: "Only you and people you share it with.",
                        icon: "lock" as const,
                      },
                    ] as const
                  ).map((option) => (
                    <OptionCard
                      key={option.value}
                      name="node-visibility"
                      value={option.value}
                      checked={visibility === option.value}
                      onChange={() => setVisibility(option.value)}
                      icon={option.icon}
                      label={option.label}
                      description={option.description}
                      disabled={isLoading}
                    />
                  ))}
                </div>
                <p className="mt-2 text-xs text-base-content/65">
                  You can change this or share with specific people afterward.
                </p>
              </fieldset>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-sm text-error"
              >
                {error}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-base-300/60 px-6 py-4">
            <Button
              className="btn btn-ghost"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="btn btn-primary min-w-32"
              disabled={isLoading || !name.trim()}
            >
              {isLoading ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                submitLabel
              )}
            </Button>
          </div>
        </form>
      </div>
      <div
        className="modal-backdrop"
        aria-hidden="true"
        onClick={() => {
          if (!isLoading) onClose();
        }}
      />
    </dialog>
  );
}

type OptionCardProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  icon: IconName;
  label: string;
  description: string;
  disabled?: boolean;
  compact?: boolean;
};

function OptionCard({
  name,
  value,
  checked,
  onChange,
  icon,
  label,
  description,
  disabled,
  compact = false,
}: OptionCardProps) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
        compact ? "sm:flex-col sm:gap-2 sm:p-3" : ""
      } ${
        checked
          ? "border-primary bg-primary/[0.06]"
          : "border-base-300/80 hover:border-base-content/25 hover:bg-base-200/40"
      } ${disabled ? "pointer-events-none opacity-60" : ""}`}
    >
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
          compact ? "sm:mt-0" : ""
        } ${
          checked
            ? "bg-primary/12 text-primary"
            : "bg-base-200 text-base-content/65"
        }`}
      >
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span
          className={`mt-0.5 block text-xs leading-relaxed text-base-content/65 ${
            compact ? "line-clamp-2" : ""
          }`}
        >
          {description}
        </span>
      </span>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className={`radio radio-primary radio-sm mt-1.5 shrink-0 ${
          compact ? "sm:hidden" : ""
        }`}
      />
    </label>
  );
}
