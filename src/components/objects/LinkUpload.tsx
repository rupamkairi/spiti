import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import Button from "@/components/editors/Buttons";
import Icon from "@/components/ui/Icon";

export default function LinkUpload() {
  const saveObject = useMutation(api.functions.object.saveObject);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("link/youtube");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url || !name) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await saveObject({
        url,
        name,
        type,
      });
      setUrl("");
      setName("");
    } catch (err) {
      console.error("Failed to save link:", err);
      setError("Could not save that link. Check the address and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div>
        <label htmlFor="link-type" className="mb-1.5 block text-sm font-medium">
          Type
        </label>
        <select
          id="link-type"
          className="select w-full"
          value={type}
          onChange={(e) => setType(e.target.value)}
          disabled={isSubmitting}
        >
          <option value="link/youtube">YouTube</option>
          <option value="link/instagram">Instagram</option>
          <option value="link/other">Other link</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="link-title"
          className="mb-1.5 block text-sm font-medium"
        >
          Title
        </label>
        <input
          id="link-title"
          type="text"
          placeholder="e.g. House tour video"
          className="input w-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          disabled={isSubmitting}
        />
      </div>

      <div>
        <label htmlFor="link-url" className="mb-1.5 block text-sm font-medium">
          URL
        </label>
        <input
          id="link-url"
          type="url"
          placeholder="https://…"
          className="input w-full"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          disabled={isSubmitting}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
        >
          {error}
        </div>
      )}

      <Button
        type="submit"
        className="btn btn-primary w-full gap-2"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <span className="loading loading-spinner loading-xs"></span>
        ) : (
          <Icon name="link" size={16} />
        )}
        {isSubmitting ? "Adding…" : "Add link"}
      </Button>
    </form>
  );
}
