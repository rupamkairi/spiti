import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "@/components/editors/Buttons";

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

  const people = (members ?? []).filter((member) => member._id !== props.ownerId);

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
      <div className="modal-box max-w-lg">
        <h3 className="font-bold text-lg">Access</h3>

        <div className="py-4 space-y-5">
          <div className="space-y-2">
            <span className="text-sm font-semibold">Visibility</span>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="radio"
                name="visibility"
                className="radio radio-primary"
                checked={visibility === "public"}
                onChange={() => setVisibility("public")}
                disabled={isSaving}
              />
              <span>
                <span className="font-medium">Public</span>
                <span className="text-sm text-base-content/60 block">
                  Everyone in the house can view it
                </span>
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="radio"
                name="visibility"
                className="radio radio-primary"
                checked={visibility === "private"}
                onChange={() => setVisibility("private")}
                disabled={isSaving}
              />
              <span>
                <span className="font-medium">Private</span>
                <span className="text-sm text-base-content/60 block">
                  Only you and the people below can see it
                </span>
              </span>
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-semibold">People with access</span>
            {members === undefined ? (
              <div className="flex justify-center py-4">
                <span className="loading loading-spinner loading-md"></span>
              </div>
            ) : people.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No other members yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {people.map((member) => (
                  <div
                    key={member._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-base-300 p-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {member.name ?? member.username ?? "Unknown"}
                      </p>
                      {member.name && member.username && (
                        <p className="truncate text-xs text-base-content/60">
                          {member.username}
                        </p>
                      )}
                    </div>
                    <select
                      className="select select-bordered select-sm"
                      value={levels[member._id] ?? "none"}
                      onChange={(e) => {
                        const value = e.target.value as MemberLevel;
                        setLevels((prev) => ({
                          ...prev,
                          [member._id]: value,
                        }));
                      }}
                      disabled={isSaving}
                    >
                      <option value="none">No access</option>
                      <option value="view">Can view</option>
                      <option value="edit">Can edit</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-base-content/60">
              View access lets people read. Edit access lets them change
              content. Only the owner can delete or change access.
            </p>
          </div>

          {error && (
            <div className="alert alert-error text-sm">
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="modal-action">
          <Button
            className="btn"
            onClick={props.onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving || members === undefined}
          >
            {isSaving ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Save Access"
            )}
          </Button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <Button onClick={props.onClose}>close</Button>
      </form>
    </dialog>
  );
}
