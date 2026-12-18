import { useRef, useState, type FormEvent } from "react";
import Icon from "./Icon";

type EditableTitleProps = {
  value: string;
  canEdit: boolean;
  entityLabel: string;
  onRename: (name: string) => Promise<void>;
};

/**
 * Page title with an inline rename affordance. Mirrors the file workspace's
 * editable title: a pencil button switches the heading into an input with
 * Save / Cancel, Enter saves, Escape cancels.
 */
export default function EditableTitle({
  value,
  canEdit,
  entityLabel,
  onRename,
}: EditableTitleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const startEditing = () => {
    setDraft(value);
    setError(null);
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(value);
    setError(null);
  };

  const commit = () => {
    if (isSaving) return;
    const trimmed = draft.trim();
    if (!trimmed) {
      setError("Name is required.");
      inputRef.current?.focus();
      return;
    }
    if (trimmed === value) {
      setEditing(false);
      return;
    }
    setIsSaving(true);
    setError(null);
    void onRename(trimmed)
      .then(() => {
        setEditing(false);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : `Could not rename this ${entityLabel}.`,
        );
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    commit();
  };

  if (editing) {
    return (
      <form onSubmit={handleSubmit} className="w-full min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            className="title-input min-w-0 flex-1"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                if (!isSaving) cancel();
              }
            }}
            onFocus={(event) => event.currentTarget.select()}
            aria-label={`${entityLabel} name`}
            placeholder={`Untitled ${entityLabel}`}
            disabled={isSaving}
            autoFocus
          />
          <div className="flex shrink-0 items-center gap-1 pb-1">
            <button
              type="submit"
              className="btn btn-primary btn-sm gap-1.5"
              disabled={isSaving || !draft.trim()}
            >
              {isSaving ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Icon name="check" size={14} />
              )}
              Save
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={cancel}
              disabled={isSaving}
              aria-label="Cancel rename"
              title="Cancel"
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-1 text-xs text-error">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <h1 className="min-w-0 break-words font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
        {value}
      </h1>
      {canEdit && (
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Rename ${entityLabel}`}
          title={`Rename ${entityLabel}`}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base-content/45 transition-colors hover:bg-base-200 hover:text-base-content"
        >
          <Icon name="edit" size={16} />
        </button>
      )}
    </div>
  );
}
