import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Button from "../editors/Buttons";

interface CreateNodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  parentId: Id<"folders"> | null;
}

type NodeKind = "room" | "folder" | "file";

export default function CreateNodeModal({
  isOpen,
  onClose,
  parentId,
}: CreateNodeModalProps) {
  const createRoom = useMutation(api.functions.folder.createRoom);
  const createFolder = useMutation(api.functions.folder.createFolder);
  const createFile = useMutation(api.functions.file.createFile);

  const [kind, setKind] = useState<NodeKind>(
    parentId === null ? "room" : "folder",
  );
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isRoot = parentId === null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    void (async () => {
      try {
        if (kind === "room") {
          await createRoom({ name });
        } else if (kind === "folder" && parentId !== null) {
          await createFolder({ name, parentId });
        } else if (kind === "file" && parentId !== null) {
          await createFile({ name, parentId });
        }
        setName("");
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
      <div className="modal-box">
        <h3 className="font-bold text-lg">
          {isRoot ? "Create Room" : "Create New"}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="py-4 space-y-4">
            {isRoot ? (
              <p className="text-sm text-base-content/60">
                New rooms are visible to everyone in the house.
              </p>
            ) : (
              <div className="form-control">
                <span className="label-text font-semibold mb-2">Type</span>
                <div className="flex gap-6">
                  <label className="label cursor-pointer gap-2 p-0">
                    <input
                      type="radio"
                      name="kind"
                      className="radio radio-primary"
                      checked={kind === "folder"}
                      onChange={() => setKind("folder")}
                    />
                    <span className="label-text">Folder</span>
                  </label>
                  <label className="label cursor-pointer gap-2 p-0">
                    <input
                      type="radio"
                      name="kind"
                      className="radio radio-primary"
                      checked={kind === "file"}
                      onChange={() => setKind("file")}
                    />
                    <span className="label-text">File</span>
                  </label>
                </div>
              </div>
            )}

            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold">Name</span>
              </label>
              <input
                type="text"
                placeholder="Enter name..."
                className="input input-bordered w-full"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            </div>

            {error && (
              <div className="alert alert-error text-sm">
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="modal-action">
            <Button className="btn" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading || !name.trim()}
            >
              {isLoading ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                "Create"
              )}
            </Button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <Button onClick={onClose}>close</Button>
      </form>
    </dialog>
  );
}
