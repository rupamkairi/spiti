import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "@/components/editors/Buttons";
import Icon from "@/components/ui/Icon";
import { initialOf } from "@/lib/format";

type AccessLevel = "view" | "edit";
type AccessGrant = { userId: Id<"users">; level: AccessLevel };
type Visibility = "public" | "private";
type MemberLevel = "none" | AccessLevel;

type AccessDialogProps = {
  targetType: "folder" | "file";
  targetId: Id<"folders"> | Id<"files">;
  ownerId: Id<"users">;
  visibility: Visibility;
  accessGrants: AccessGrant[];
  onClose: () => void;
};

export default function AccessDialog(props: AccessDialogProps) {
  const members = useQuery(api.functions.user.listMembers);
  const setFolderAccess = useMutation(api.functions.folder.setFolderAccess);
  const setFileAccess = useMutation(api.functions.file.setFileAccess);

  const [visibility, setVisibility] = useState<Visibility>(props.visibility);
  const [levels, setLevels] = useState<Record<string, MemberLevel>>(() => {
    const initial: Record<string, MemberLevel> = {};
    for (const grant of props.accessGrants) {
      initial[grant.userId] = grant.level;
    }
    return initial;
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const people = (members ?? []).filter(
    (member) => member._id !== props.ownerId,
  );

  const handleSave = () => {
    setIsSaving(true);
    setError(null);

    const accessGrants: AccessGrant[] = [];
    for (const [userId, level] of Object.entries(levels)) {
      if (level !== "none") {
        accessGrants.push({ userId: userId as Id<"users">, level });
      }
    }

    const request =
      props.targetType === "folder"
        ? setFolderAccess({
            folderId: props.targetId as Id<"folders">,
            visibility,
            accessGrants,
          })
        : setFileAccess({
            fileId: props.targetId as Id<"files">,
            visibility,
            accessGrants,
          });

    void request
      .then(() => {
        props.onClose();
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to save access");
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <dialog className="modal modal-open">
      <div className="modal-box w-11/12 max-w-lg overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 p-0 shadow-xl">
        <div className="border-b border-base-300/60 px-6 py-5">
          <h3 className="font-display text-xl font-semibold tracking-[-0.02em]">
            Access
          </h3>
          <p className="mt-1 text-sm text-base-content/65">
            Decide who can open this and what they can do.
          </p>
        </div>

        <div className="space-y-6 px-6 py-5">
          <fieldset className="space-y-2.5">
            <legend className="mb-2 text-sm font-medium">Visibility</legend>
            {(
              [
                {
                  value: "public",
                  label: "House",
                  description:
                    "Everyone in the house can view, edit, and share it.",
                  icon: "globe" as const,
                },
                {
                  value: "private",
                  label: "Private",
                  description: "Only you and the people below can see it.",
                  icon: "lock" as const,
                },
              ] as const
            ).map((option) => {
              const selected = visibility === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    selected
                      ? "border-primary bg-primary/[0.06]"
                      : "border-base-300/80 hover:border-base-content/25 hover:bg-base-200/40"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      selected
                        ? "bg-primary/12 text-primary"
                        : "bg-base-200 text-base-content/65"
                    }`}
                  >
                    <Icon name={option.icon} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-base-content/65">
                      {option.description}
                    </span>
                  </span>
                  <input
                    type="radio"
                    name="visibility"
                    className="radio radio-primary radio-sm mt-1.5 shrink-0"
                    checked={selected}
                    onChange={() => setVisibility(option.value)}
                    disabled={isSaving}
                  />
                </label>
              );
            })}
          </fieldset>

          <div className="space-y-2">
            <span className="block text-sm font-medium">
              People with access
            </span>
            {members === undefined ? (
              <div className="flex justify-center py-4">
                <span className="loading loading-spinner loading-md"></span>
              </div>
            ) : people.length === 0 ? (
              <p className="text-sm text-base-content/65">
                No other family members here yet.
              </p>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {people.map((member) => (
                  <div
                    key={member._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-base-300/70 p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-base-200 text-xs font-semibold text-base-content/65">
                        {initialOf(
                          member.nickname ?? member.name ?? member.username,
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {member.nickname ??
                            member.name ??
                            member.username ??
                            "Unknown"}
                        </p>
                        {(member.nickname || member.name) &&
                          member.username && (
                            <p className="truncate text-xs text-base-content/65">
                              {member.username}
                            </p>
                          )}
                      </div>
                    </div>
                    <select
                      className="select select-sm w-32 shrink-0"
                      value={levels[member._id] ?? "none"}
                      onChange={(e) => {
                        const value = e.target.value as MemberLevel;
                        setLevels((prev) => ({
                          ...prev,
                          [member._id]: value,
                        }));
                      }}
                      disabled={isSaving}
                      aria-label={`Access for ${member.nickname ?? member.name ?? member.username ?? "family member"}`}
                    >
                      <option value="none">No access</option>
                      <option value="view">Can view</option>
                      <option value="edit">Can edit</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs leading-relaxed text-base-content/65">
              View lets them read. Edit lets them add and change things. Saving
              applies to this item.
            </p>
          </div>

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
            onClick={props.onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            className="btn btn-primary min-w-32"
            onClick={handleSave}
            disabled={isSaving || members === undefined}
          >
            {isSaving ? (
              <span className="loading loading-spinner loading-xs"></span>
            ) : (
              "Save access"
            )}
          </Button>
        </div>
      </div>
      <div
        className="modal-backdrop"
        aria-hidden="true"
        onClick={() => {
          if (!isSaving) props.onClose();
        }}
      />
    </dialog>
  );
}
